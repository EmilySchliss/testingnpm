import { RefObject, useEffect } from 'react';

/**
 * Subscribes to the size of the provided element using `ResizeObserver`.
 * The callback is invoked with the most recent `ResizeObserverEntry` whenever
 * the element's box size changes.
 */
export function useResizeObserver<T extends Element>(
  elementRef: RefObject<T>,
  callback: (entry: ResizeObserverEntry) => void
) {
  useEffect(() => {
    const element = elementRef.current;
    if (!element || typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      if (entries.length > 0) {
        callback(entries[0]);
      }
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, [callback, elementRef]);
}
