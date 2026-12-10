'use client';
// 정적 페이지가 열린 뒤에도 이벤트의 마감·종료 상태를 방문자 시각에 맞춰 갱신한다.
import { useSyncExternalStore } from 'react';
import { isClaimClosed, isEventClosed } from '../lib/event-config';

// 미리 만든 HTML 은 빌드 시각 기준으로 그린다(next.config.js) — 끝난 이벤트가 진행 중으로 잠깐 비치지 않게 한다.
// 값이 없으면(테스트 등) 0 이라 아무것도 끝나지 않은 상태로 그린다.
const BUILD_TIME = Number(process.env.NEXT_PUBLIC_BUILD_TIME) || 0;

function subscribe(onChange) {
    const timer = window.setInterval(onChange, 1000);
    return () => window.clearInterval(timer);
}

export function useEventClosed() {
    return useSyncExternalStore(subscribe, isEventClosed, () => isEventClosed(BUILD_TIME));
}

export function useClaimClosed() {
    return useSyncExternalStore(subscribe, isClaimClosed, () => isClaimClosed(BUILD_TIME));
}
