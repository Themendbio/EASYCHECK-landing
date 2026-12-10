'use client';
// 옛 이벤트 주소로 온 방문을 번호 주소로 넘긴다 — 카카오가 붙여 준 쿼리(code·state·error)를 그대로 들고 간다.
import { useEffect } from 'react';
import { legacyForwardUrl } from '../../../lib/events';

export function LegacyForward({ to, message = '이벤트 페이지로 이동 중입니다.' }) {
    useEffect(() => {
        const target = legacyForwardUrl(window.location.pathname, window.location.search);
        window.location.replace(target ?? to);
    }, [to]);

    // 스크립트가 늦거나 꺼져 있어도 길이 끊기지 않게 링크를 남긴다
    return (
        <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-bg-base px-6 text-center">
            <p className="text-[15px] text-text-secondary">{message}</p>
            <a
                href={to}
                className="focus-ring rounded text-[14px] font-bold text-brand-primary underline underline-offset-4"
            >
                바로 이동하기
            </a>
        </main>
    );
}
