import { useEffect, useState } from 'react';

const kept = new Map<string, unknown>();

/** Loads something once and keeps it, so that a page that needs it can be drawn with it right away. */
export async function keep<T>(key: string, load: () => Promise<T>): Promise<T> {
  if (!kept.has(key)) kept.set(key, await load());
  return kept.get(key) as T;
}

/** What is kept under the key; until it has loaded, what was shown before (undefined at first). */
export function useKept<T>(key: string, load: () => Promise<T>): T | undefined {
  const [shown, setShown] = useState(() => kept.get(key) as T | undefined);
  useEffect(() => {
    let live = true;
    keep(key, load).then((value) => { if (live) setShown(() => value); }, () => undefined);
    return () => { live = false; };
    // The key says what is loaded.
  }, [key]);
  return (kept.get(key) as T | undefined) ?? shown;
}
