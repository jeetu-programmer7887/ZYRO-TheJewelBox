import { useSyncExternalStore } from 'react';

// True only on devices with a real hover pointer (mouse / trackpad).
// Touch screens report false, so hover-only effects never "stick" after a tap.
const QUERY = '(hover: hover) and (pointer: fine)';

const subscribe = (callback) => {
    if (typeof window === 'undefined' || !window.matchMedia) return () => {};
    const mql = window.matchMedia(QUERY);
    mql.addEventListener?.('change', callback);
    return () => mql.removeEventListener?.('change', callback);
};

const getSnapshot = () =>
    typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(QUERY).matches;

const getServerSnapshot = () => false;

const useCanHover = () => useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

export default useCanHover;
