import { useEffect, useRef } from 'react';

const MARKER = 'closeOnBack';

// While `open` is true, the browser's back button (or the back gesture) calls `onClose` instead of leaving the page.
// Opening adds a history entry; closing in the app removes it again, so the history stays as it was.
export function useCloseOnBack(open, onClose) {
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    window.history.pushState({ [MARKER]: true }, '');
    let leftByBack = false;
    const handlePopState = (event) => {
      // Landing on another of our entries (a quick close and reopen) is not a request to close.
      if (event.state?.[MARKER]) {
        return;
      }
      leftByBack = true;
      onCloseRef.current();
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (!leftByBack && window.history.state?.[MARKER]) {
        window.history.back();
      }
    };
  }, [open]);
}
