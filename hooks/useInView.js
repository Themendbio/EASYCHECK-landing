'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange) {
    const mql = window.matchMedia?.(REDUCED_MOTION);
    if (!mql) return () => {};
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
}

const prefersReducedMotion = () => Boolean(window.matchMedia?.(REDUCED_MOTION).matches);

// IntersectionObserver 기반 useInView 훅 (재진입 시마다 재실행).
// 진입/이탈마다 inView를 토글하므로 재스크롤 시 애니메이션이 다시 재생됨.
export function useInView(
    options = { threshold: 0.15, rootMargin: '0px 0px -80px 0px' },
    deps = [],
) {
    const ref = useRef(null);
    const [inView, setInView] = useState(false);
    // Reduce motion: skip observer, show immediately.
    const reduced = useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false);
    useEffect(() => {
        const el = ref.current;
        if (!el || reduced) return;
        const io = new IntersectionObserver(([entry]) => {
            setInView(entry.isIntersecting);
        }, options);
        io.observe(el);
        return () => io.disconnect();
    }, [reduced, ...deps]);
    return [ref, reduced || inView];
}
