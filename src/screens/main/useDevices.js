import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Статус нажатия по ключу: 'sending' | 'waking' | 'opened' | 'error' | undefined.
 * run(key, send, opts) — send() это любая async-функция (Firebase или MQTT).
 * opts.pending — статус на время ожидания, opts.done — после успеха (null = сбросить).
 */
export function usePulse() {
  const [status, setStatus] = useState({});
  const timers = useRef({});

  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  const setFor = useCallback((key, value, resetMs) => {
    setStatus((s) => ({ ...s, [key]: value }));
    clearTimeout(timers.current[key]);
    if (resetMs) {
      timers.current[key] = setTimeout(
        () => setStatus((s) => ({ ...s, [key]: undefined })),
        resetMs,
      );
    }
  }, []);

  const run = useCallback(
    async (key, send, { pending = "sending", done = "opened" } = {}) => {
      setFor(key, pending);
      try {
        await send();
        setFor(key, done || undefined, done ? 3000 : 0);
        return { ok: true };
      } catch (e) {
        setFor(key, "error", 2500);
        return { ok: false, error: e?.message || "Не удалось отправить сигнал" };
      }
    },
    [setFor],
  );

  return { status, run };
}
