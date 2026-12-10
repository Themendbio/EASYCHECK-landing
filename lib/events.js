// 이벤트 목록의 정본 — 번호·기간·공개 여부와 옛 주소 넘김을 여기 한 곳에 적는다. 번호 주소 화면과 사이트맵은 이 번호를 가리키는 글 파일(content/posts)에서 나온다.
import { EVENT } from './event-config.js';

// 번호는 한번 주면 바꾸지 않는다. 새 이벤트는 다음 번호로 맨 아래에 추가하고,
// 공개 이벤트(listed)는 content/posts 에 role: guide 안내 글을 함께 둔다(당첨자 발표가 있으면 role: winners 글도).
// 시각은 모두 KST 로 적는다. endsAt 이 지나면 저절로 종료로 넘어간다.
export const EVENTS = [
    {
        no: 1,
        title: 'EASYCHECK 경품 이벤트',
        startsAt: '2026-08-19T00:00:00+09:00',
        endsAt: EVENT.PREREG_DEADLINE,
        listed: true,
        hasWinners: true,
    },
    {
        // 전시 현장 QR 로만 들어오는 이벤트 — 번호만 잡아 두고 목록·번호 주소에는 올리지 않는다(/event/booth).
        no: 2,
        title: '전시 방문 쿠폰',
        startsAt: '2026-12-04T00:00:00+09:00',
        endsAt: EVENT.BOOTH.CLAIM_END,
        listed: false,
        hasWinners: false,
    },
];

export function eventPath(no) {
    return `/event/${no}`;
}

export function winnersPath(no) {
    return `/event/${no}/winners`;
}

// 번호 주소로 옮기기 전의 주소 — 외부에 공유됐고 /event/prereg 는 카카오 로그인이 돌아오는 주소라 계속 받아서 넘긴다
export const LEGACY_PATHS = {
    '/event/prereg': eventPath(1),
    '/event/winners': winnersPath(1),
};

const trimSlash = (pathname) => (pathname === '/' ? '/' : pathname.replace(/\/+$/, ''));

// 옛 주소로 온 요청이 가야 할 새 주소(쿼리 유지). 옛 주소가 아니면 null.
// 카카오에 등록된 귀환 주소는 /event/prereg 하나라, 당첨 확인 로그인은 state 로 가려 당첨자 발표로 보낸다.
export function legacyForwardUrl(pathname, search = '') {
    const from = trimSlash(pathname);
    let to = LEGACY_PATHS[from];
    if (!to) return null;
    if (from === '/event/prereg') {
        const params = new URLSearchParams(search);
        const returned = params.get('code') || params.get('error');
        if (returned && params.get('state') === EVENT.WINNERS_AUTH_STATE) to = winnersPath(1);
    }
    return `${to}${search}`;
}

// 이벤트 목록 주소(/event)는 화면이 없고 EASYCHECK 소식 란으로 넘긴다 — 쿼리를 넘기는 옛 주소 표(LEGACY_PATHS)와 따로 둔다
export const EVENT_LIST_FORWARD = '/easycheck#news';

// 페이지가 선언할 canonical 경로 — 옛 주소는 새 주소를, 목록 주소는 EASYCHECK 를 가리킨다
export function canonicalPath(pathname) {
    const path = trimSlash(pathname);
    if (path === '/event') return '/easycheck';
    return LEGACY_PATHS[path] ?? path;
}
