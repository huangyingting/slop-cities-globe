type RecordedListener = {
  target: EventTarget;
  type: string;
  listener: EventListenerOrEventListenerObject;
  options: boolean | AddEventListenerOptions | undefined;
};

/**
 * Tracks window/document event listeners registered by shared engine & city
 * modules while a unified city is mounted, and removes all of them on unmount.
 */
export function createListenerScope() {
  const recorded: RecordedListener[] = [];
  const origWinAdd = window.addEventListener.bind(window);
  const origDocAdd = document.addEventListener.bind(document);
  let active = false;

  const begin = () => {
    if (active) return;
    active = true;
    window.addEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      recorded.push({ target: window, type, listener, options });
      return origWinAdd(type, listener, options);
    }) as typeof window.addEventListener;

    document.addEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      recorded.push({ target: document, type, listener, options });
      return origDocAdd(type, listener, options);
    }) as typeof document.addEventListener;
  };

  const end = () => {
    if (!active) return;
    active = false;
    window.addEventListener = origWinAdd;
    document.addEventListener = origDocAdd;
  };

  const dispose = () => {
    end();
    for (const item of recorded) {
      try {
        item.target.removeEventListener(item.type, item.listener, item.options);
      } catch {
        /* ignore */
      }
    }
    recorded.length = 0;
  };

  return { begin, end, dispose };
}
