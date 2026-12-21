import { useCallback, useDeferredValue, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

/**
 * The query string with one parameter set (or removed when empty), built from the address bar rather than the last
 * render: a search flushed as focus leaves the field and a filter chosen in the same gesture then both survive.
 */
function withParam(key: string, value: string): URLSearchParams {
  const next = new URLSearchParams(window.location.search);
  if (value) next.set(key, value);
  else next.delete(key);
  return next;
}

/** Sets one query parameter of the current page as a replace, so filters can be shared without adding history entries. */
export function useSetParam() {
  const [, setParams] = useSearchParams();
  return useCallback((key: string, value: string) => setParams(withParam(key, value), { replace: true }), [setParams]);
}

/** Longer text is cut to this length, so a pasted page or a crafted link cannot bloat the URL or the filter work. */
export const MAX_QUERY = 200;

/**
 * The text of a search box. Typing updates local state, so the input never waits on the router;
 * the text reaches the URL's `key` parameter a moment after the last keystroke, as a replace, so a search
 * can be shared, Back restores it and typing adds no history entries. `flush` writes it at once: the
 * search field calls it on Enter and when focus leaves the field, which happens before any link or
 * control elsewhere is used, so the last character is never lost by navigating away.
 * `query` is a deferred copy for the (slower) filtering.
 */
export function useSearchQuery(key = 'q', delayMs = 300) {
  const [params, setParams] = useSearchParams();
  const fromUrl = (params.get(key) ?? '').slice(0, MAX_QUERY);
  const [text, setTextState] = useState(fromUrl);
  const written = useRef(fromUrl);
  const latest = useRef(fromUrl);

  // The URL changed from outside (Back, a link, "Clear filters"): show what it says now.
  useEffect(() => {
    if (fromUrl === written.current) return;
    written.current = fromUrl;
    latest.current = fromUrl;
    setTextState(fromUrl);
  }, [fromUrl]);

  // The page this field belongs to; nothing is written once the reader has already moved to another one.
  const { pathname } = useLocation();
  const write = useCallback(
    (value: string) => {
      if (value === written.current || window.location.pathname !== pathname) return;
      written.current = value;
      setParams(withParam(key, value), { replace: true });
    },
    [key, pathname, setParams],
  );

  useEffect(() => {
    if (text === written.current) return;
    const timer = window.setTimeout(() => write(text), delayMs);
    return () => window.clearTimeout(timer);
  }, [text, delayMs, write]);

  const setText = useCallback((value: string) => {
    const capped = value.slice(0, MAX_QUERY);
    latest.current = capped;
    setTextState(capped);
  }, []);

  const flush = useCallback(() => write(latest.current), [write]);

  return { text, setText, flush, query: useDeferredValue(text) };
}
