// 이벤트 목록의 정본 — 번호·기간·공개 여부를 여기 한 곳에 적고, 목록 화면·번호 주소·사이트맵·옛 주소 넘김이 모두 이 파일에서 나온다.
import { EVENT } from './event-config.js';

// 번호는 한번 주면 바꾸지 않는다. 새 이벤트는 다음 번호로 맨 아래에 추가하고,
// 공개 이벤트(listed)는 app/event/_details/index.js 에 상세 화면을 함께 등록한다.
// 시각은 모두 KST 로 적는다. endsAt 이 지나면 저절로 종료로 넘어간다.
export const EVENTS = [
    {
        no: 1,
        title: 'EASYCHECK 경품 이벤트',
        startsAt: '2026-08-19T00:00:00+09:00',
        endsAt: EVENT.PREREG_DEADLINE,
        listed: true,
        hasWinners: true,
        image: '/images/prize-watch.webp',
        imageAlt: '갤럭시 워치8',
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

export function isEnded(event, now = Date.now()) {
    return now > Date.parse(event.endsAt);
}

const listed = () => EVENTS.filter((e) => e.listed);
const newestFirst = (a, b) => b.no - a.no;

// 끝난 공개 이벤트 번호를 이은 글자 — 시각이 흘러도 값이 같으면 화면을 다시 그리지 않게 하는 스냅샷
export function endedKey(now = Date.now()) {
    return listed()
        .filter((e) => isEnded(e, now))
        .map((e) => e.no)
        .join(',');
}

// 공개 이벤트를 진행 중과 종료로 나눈다. 각각 번호 큰 순.
export function splitEvents(now = Date.now()) {
    const all = listed().sort(newestFirst);
    return {
        ongoing: all.filter((e) => !isEnded(e, now)),
        ended: all.filter((e) => isEnded(e, now)),
    };
}

// 시각 → KST 달력 날짜
function kstDate(time) {
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date(time));
    const pick = (type) => parts.find((p) => p.type === type)?.value;
    return { year: pick('year'), month: pick('month'), day: pick('day') };
}

// 종료일까지 남은 날(KST 달력 기준, 종료일 당일은 0)
export function daysLeft(event, now = Date.now()) {
    const day = (time) => {
        const { year, month, day: d } = kstDate(time);
        return Date.UTC(Number(year), Number(month) - 1, Number(d));
    };
    return Math.round((day(Date.parse(event.endsAt)) - day(now)) / 86_400_000);
}

// 목록 화면이 다시 그려져야 하는 순간(이벤트 종료, 한국 날짜 변경)에만 달라지는 글자 — '끝난 번호|YYYY-MM-DD'
export function boardSnapshot(now = Date.now()) {
    const { year, month, day } = kstDate(now);
    return `${endedKey(now)}|${year}-${month}-${day}`;
}

// 스냅샷 → 목록 화면의 두 구역. 진행 중 이벤트에는 남은 날(daysLeft)을 붙인다.
export function boardFromSnapshot(snapshot) {
    const [key, date] = snapshot.split('|');
    const endedNos = key ? key.split(',').map(Number) : [];
    const today = Date.parse(`${date}T12:00:00+09:00`);
    const all = listed().sort(newestFirst);
    return {
        ongoing: all
            .filter((e) => !endedNos.includes(e.no))
            .map((e) => ({ ...e, daysLeft: daysLeft(e, today) })),
        ended: all.filter((e) => endedNos.includes(e.no)),
    };
}

// '2026.08.19 ~ 10.31' — 해가 바뀌면 끝에도 해를 붙인다
export function formatPeriod(event) {
    const start = kstDate(Date.parse(event.startsAt));
    const end = kstDate(Date.parse(event.endsAt));
    const endYear = end.year === start.year ? '' : `${end.year}.`;
    return `${start.year}.${start.month}.${start.day} ~ ${endYear}${end.month}.${end.day}`;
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

// 페이지가 선언할 canonical 경로 — 옛 주소는 새 주소를 가리킨다
export function canonicalPath(pathname) {
    const path = trimSlash(pathname);
    return LEGACY_PATHS[path] ?? path;
}
