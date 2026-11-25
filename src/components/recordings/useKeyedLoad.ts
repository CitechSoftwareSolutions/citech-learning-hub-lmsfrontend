import { useEffect, useState } from 'react';

/**
 * Loads data for a key and reloads whenever the key changes. `loading` is derived (a result only counts once
 * it matches the current key), so nothing is set synchronously in the effect, and a slow older request can
 * never overwrite a newer one. A key of null means "nothing to load yet".
 *
 * `latest` keeps the last result that arrived, even while a newer one is loading, for things like header
 * counts that should not flicker away on every filter change.
 */
export function useKeyedLoad<T>(key: string | null, load: () => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ key: string; attempt: number; value: T | null; error: string | null } | null>(null);
  const [latest, setLatest] = useState<T | null>(null);

  useEffect(() => {
    if (key === null) return;
    let ignore = false;
    load()
      .then((value) => {
        if (ignore) return;
        setState({ key, attempt, value, error: null });
        setLatest(value);
      })
      .catch((err: unknown) => {
        if (ignore) return;
        setState({ key, attempt, value: null, error: err instanceof Error ? err.message : 'Something went wrong while loading.' });
      });
    return () => {
      ignore = true;
    };
    // `load` is a new function on every render; only the key (and an explicit reload) should restart the request
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  const ready = key !== null && state !== null && state.key === key && state.attempt === attempt;
  return {
    value: ready ? state.value : null,
    error: ready ? state.error : null,
    loading: key !== null && !ready,
    latest,
    reload: () => setAttempt((n) => n + 1),
  };
}
