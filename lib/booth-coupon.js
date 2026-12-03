// 부스 쿠폰 페이지의 순수 로직 — 서버 응답을 화면 이름으로 바꾸고 날짜를 KST로 표기한다.

const SERVER_STATUSES = [
    'registered',
    'activated',
    'subscribed',
    'expired',
    'closed',
    'invalid_code',
];

// ISO8601 → KST 기준 'M월 D일'. 비었거나 해석할 수 없으면 ''.
export function formatKstDate(iso) {
    const time = iso ? Date.parse(iso) : NaN;
    if (Number.isNaN(time)) return '';
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        month: 'numeric',
        day: 'numeric',
    }).formatToParts(new Date(time));
    const pick = (type) => parts.find((p) => p.type === type)?.value;
    return `${pick('month')}월 ${pick('day')}일`;
}

// ISO8601 → KST 기준 'MM.DD' — 쿠폰 그림의 큰 날짜. 비었거나 해석할 수 없으면 ''.
export function formatKstDotDate(iso) {
    const time = iso ? Date.parse(iso) : NaN;
    if (Number.isNaN(time)) return '';
    const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(new Date(time));
    const pick = (type) => parts.find((p) => p.type === type)?.value;
    return `${pick('month')}.${pick('day')}`;
}

// ISO8601 → KST 기준 'YYYY년 M월 D일' — 유의사항처럼 해를 밝혀야 하는 곳. 해석할 수 없으면 ''.
export function formatKstFullDate(iso) {
    const time = iso ? Date.parse(iso) : NaN;
    if (Number.isNaN(time)) return '';
    const year = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        year: 'numeric',
    }).format(new Date(time));
    return `${year}년 ${formatKstDate(iso)}`;
}

// 응답(없으면 null)과 흐름 상태로 보여 줄 화면을 정한다.
// hasCode: 부스 코드(c)가 있고, 카카오에서 돌아왔다면 state 도 같았는가. failed: SDK·통신 실패.
export function boothView(response, { hasCode, failed }) {
    if (!hasCode) return 'invalid_code';
    if (failed) return 'error';
    if (!response) return 'idle';
    const status = response.status;
    if (!SERVER_STATUSES.includes(status)) return 'error';
    // 날짜가 화면의 큰 글씨라 없으면 보여 줄 게 없다
    if (status === 'registered' && !formatKstDate(response.join_by)) return 'error';
    if (status === 'activated' && !formatKstDate(response.free_until)) return 'error';
    // 기한 없이 온 만료는 이미 쓴 쿠폰이다(쓴 뒤 탈퇴·재가입) — 기한 문제가 아니라 따로 안내한다
    if (status === 'expired' && !formatKstDate(response.join_by)) return 'used';
    return status;
}

// 주소의 쿼리를 해석한다. 카카오에서 돌아오면 부스 코드는 돌아온 state 그대로이고(맞는지는 서버가 판정),
// 처음 진입이면 c 다. state 가 없거나 비면 부스 코드도 인가 코드도 쓰지 않는다.
export function parseBoothReturn(search) {
    const params = new URLSearchParams(search);
    const code = params.get('code');
    const state = params.get('state');
    const returned = Boolean(code || state || params.get('error'));
    if (!returned) return { boothCode: params.get('c') || null, pendingCode: null, returned };
    return { boothCode: state || null, pendingCode: state ? code || null : null, returned };
}

// 200 응답 본문이 해석할 수 있는 객체인가 — JSON null 같은 값이 로딩에 머물지 않게 한다
export function isBoothResponse(body) {
    return typeof body === 'object' && body !== null && !Array.isArray(body);
}
