'use client';
// 정적 페이지가 열린 뒤에도 이벤트의 마감·종료 상태를 방문자 시각에 맞춰 갱신한다.
import { useMemo, useSyncExternalStore } from 'react';
import { isClaimClosed, isEventClosed } from '../lib/event-config';
import { boardFromSnapshot, boardSnapshot } from '../lib/events';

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

// 이벤트 목록의 진행 중/종료 두 구역 — 종료 시각이 지나거나 날짜가 바뀌면 다시 그린다
export function useEventBoard() {
    const snapshot = useSyncExternalStore(
        subscribe,
        () => boardSnapshot(),
        () => boardSnapshot(BUILD_TIME),
    );
    return useMemo(() => boardFromSnapshot(snapshot), [snapshot]);
}
