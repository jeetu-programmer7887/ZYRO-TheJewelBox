import { useEffect, useRef, useState } from 'react';

// Shared motion primitives. The matching CSS (.zy-reveal, .animate-infinity,
// .zy-img-loader, reduced-motion rules) lives in index.css.

// ---------------------------------------------------------------------------
// One IntersectionObserver for every <Reveal>, so long infinite-scroll grids
// don't create hundreds of observers. Items that enter together are staggered.
// ---------------------------------------------------------------------------
const STAGGER_MS = 70;
const MAX_STAGGER_STEPS = 6;
let sharedObserver = null;
const revealCallbacks = new Map();

const getObserver = () => {
    if (sharedObserver || typeof IntersectionObserver === 'undefined') return sharedObserver;
    sharedObserver = new IntersectionObserver((entries) => {
        let step = 0;
        entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const callback = revealCallbacks.get(entry.target);
            sharedObserver.unobserve(entry.target);
            revealCallbacks.delete(entry.target);
            if (callback) callback(Math.min(step++, MAX_STAGGER_STEPS) * STAGGER_MS);
        });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    return sharedObserver;
};

/**
 * Fades and slides its children up the first time they scroll into view.
 * Renders a wrapper element (default <div>) so the child's own hover
 * transitions are never delayed or overridden.
 */
export const Reveal = ({ as = 'div', className = '', delay = 0, children, style, ...rest }) => {
    const Tag = as;
    const ref = useRef(null);
    const [revealDelay, setRevealDelay] = useState(null);

    useEffect(() => {
        const node = ref.current;
        if (!node) return;
        const observer = getObserver();
        if (!observer) {
            setRevealDelay(0);
            return;
        }
        revealCallbacks.set(node, (stagger) => setRevealDelay(stagger));
        observer.observe(node);
        return () => {
            observer.unobserve(node);
            revealCallbacks.delete(node);
        };
    }, []);

    const shown = revealDelay !== null;
    const totalDelay = (revealDelay || 0) + delay;
    return (
        <Tag
            ref={ref}
            className={`zy-reveal ${shown ? 'is-in' : ''} ${className}`}
            style={totalDelay ? { ...style, transitionDelay: `${totalDelay}ms` } : style}
            {...rest}
        >
            {children}
        </Tag>
    );
};

const INFINITY_PATH = "M25,45 C5,45 5,5 25,5 C45,5 55,45 75,45 C95,45 95,5 75,5 C55,5 45,45 25,45 Z";

/** The brand's infinity loader (same SVG the cart and wishlist already used). */
export const InfinityLoader = ({ size = 120, strokeWidth = 4, className = 'text-(--color-green)' }) => (
    <svg width={size} height={size / 2} viewBox="0 0 100 50" className={className} aria-hidden="true">
        <path d={INFINITY_PATH} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeOpacity="0.1" />
        <path
            d={INFINITY_PATH}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray="110 330"
            className="animate-infinity"
        />
    </svg>
);

/** Full-block loading state: infinity loader plus a caption. */
export const PageLoader = ({ label, className = 'min-h-[45vh]' }) => (
    <div className={`flex flex-col items-center justify-center space-y-6 ${className}`} role="status" aria-live="polite">
        <div className="relative">
            <InfinityLoader />
        </div>
        {label && (
            <p className="text-sm font-semibold tracking-[0.3em] text-(--color-green) animate-pulse uppercase">{label}</p>
        )}
    </div>
);

/**
 * An <img> with an infinity-loader overlay that fades away once the image
 * has loaded (or failed). The parent must be `position: relative`.
 * All img props and classes pass straight through, so existing hover effects keep working.
 */
export const LoadingImage = ({ src, loaderSize = 56, overlayClassName = '', onLoad, onError, ...imgProps }) => {
    const imgRef = useRef(null);
    const [loadedSrc, setLoadedSrc] = useState(null);
    const [removedSrc, setRemovedSrc] = useState(null);
    const loaded = loadedSrc === src;

    // Images served from cache may finish before React attaches onLoad
    useEffect(() => {
        const img = imgRef.current;
        if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
    }, [src]);

    // Unmount the overlay after its fade so idle SVG animations don't keep running
    useEffect(() => {
        if (!loaded) return;
        const timer = setTimeout(() => setRemovedSrc(src), 700);
        return () => clearTimeout(timer);
    }, [loaded, src]);

    return (
        <>
            <img
                ref={imgRef}
                src={src}
                onLoad={(e) => { setLoadedSrc(src); onLoad?.(e); }}
                onError={(e) => { setLoadedSrc(src); onError?.(e); }}
                {...imgProps}
            />
            {removedSrc !== src && (
                <span aria-hidden="true" className={`zy-img-loader ${loaded ? 'is-done' : ''} ${overlayClassName}`}>
                    <InfinityLoader size={loaderSize} strokeWidth={5} />
                </span>
            )}
        </>
    );
};
