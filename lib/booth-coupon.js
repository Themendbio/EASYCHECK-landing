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
    return status;
}
