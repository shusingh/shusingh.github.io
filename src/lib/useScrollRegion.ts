import { useEffect, useRef, useState } from 'react';

interface RegionProps {
  role?: 'region';
  tabIndex?: number;
  'aria-label'?: string;
}

/**
 * For a box that may scroll sideways (a wide diagram, table or code block): while it does, it is a focusable,
 * labelled region so keyboard users can scroll it too; while it fits, it stays out of the tab order.
 * A label that depends on where the box sits in the page can be given as a function of the rendered box.
 */
export function useScrollRegion<T extends HTMLElement>(label: string | ((el: T) => string)) {
  const ref = useRef<T>(null);
  const [scrolls, setScrolls] = useState(false);
  const [measured, setMeasured] = useState('');
  const labelRef = useRef(label);
  labelRef.current = label;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      const next = el.scrollWidth > el.clientWidth + 1;
      const named = labelRef.current;
      if (next && typeof named === 'function') setMeasured(named(el));
      setScrolls(next);
    };
    check();
    // A font swap can change the scroll width without resizing the region itself.
    void document.fonts?.ready.then(() => { if (el.isConnected) check(); });
    const observer = new ResizeObserver(check);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, []);
  const regionProps: RegionProps = scrolls ? { role: 'region', tabIndex: 0, 'aria-label': typeof label === 'string' ? label : measured } : {};
  return { ref, regionProps };
}
