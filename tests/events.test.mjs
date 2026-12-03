// 이벤트 목록의 번호·진행/종료 판정·기간 표기와 옛 주소 넘김 규칙을 검사한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { EVENT } from '../lib/event-config.js';
import {
    EVENTS,
    LEGACY_PATHS,
    boardFromSnapshot,
    boardSnapshot,
    canonicalPath,
    daysLeft,
    endedKey,
    eventPath,
    formatPeriod,
    isEnded,
    legacyForwardUrl,
    winnersPath,
} from '../lib/events.js';

const at = (iso) => Date.parse(iso);
const prize = EVENTS.find((e) => e.no === 1);
const nos = (list) => list.map((e) => e.no);
const boardAt = (iso) => boardFromSnapshot(boardSnapshot(at(iso)));

test('번호는 1부터 겹치지 않게 이어지고 주소는 번호로 만든다', () => {
    assert.deepEqual(
        nos(EVENTS),
        EVENTS.map((_, i) => i + 1),
    );
    assert.equal(eventPath(1), '/event/1');
    assert.equal(winnersPath(1), '/event/1/winners');
    assert.equal(EVENT.WINNERS_PATH, winnersPath(1));
    for (const e of EVENTS) {
        assert.ok(at(e.startsAt) < at(e.endsAt), `${e.no}번 기간`);
    }
});

test('종료 시각(KST)이 지난 직후부터 종료로 본다', () => {
    assert.equal(isEnded(prize, at('2026-10-31T23:59:59+09:00')), false);
    assert.equal(isEnded(prize, at('2026-10-31T14:59:59Z')), false);
    assert.equal(isEnded(prize, at('2026-10-31T23:59:59.001+09:00')), true);
    assert.equal(endedKey(at('2026-10-01T00:00:00+09:00')), '');
    assert.equal(endedKey(at('2026-12-04T12:00:00+09:00')), '1');
});

test('공개 목록은 진행 중과 종료로 나뉘고 비공개 이벤트는 어느 쪽에도 없다', () => {
    const before = boardAt('2026-10-01T00:00:00+09:00');
    assert.deepEqual(nos(before.ongoing), [1]);
    assert.deepEqual(nos(before.ended), []);
    // 부스 쿠폰(2번)이 진행 중인 12/4 에도 공개 목록에는 1번만 있다
    const during = boardAt('2026-12-04T12:00:00+09:00');
    assert.deepEqual(nos(during.ongoing), []);
    assert.deepEqual(nos(during.ended), [1]);
    const booth = EVENTS.find((e) => e.no === 2);
    assert.equal(booth.listed, false);
    assert.equal(isEnded(booth, at('2026-12-05T23:59:59+09:00')), false);
});

test('남은 날은 KST 달력 날짜로 센다', () => {
    assert.equal(daysLeft(prize, at('2026-10-28T12:00:00+09:00')), 3);
    assert.equal(daysLeft(prize, at('2026-10-30T23:50:00+09:00')), 1);
    // UTC 로는 아직 10/30 이지만 한국은 종료일 당일이다
    assert.equal(daysLeft(prize, at('2026-10-31T00:10:00+09:00')), 0);
    assert.equal(daysLeft(prize, at('2026-10-31T23:59:59+09:00')), 0);
});

test('기간은 한 형식으로 적고 해가 바뀔 때만 끝에도 해를 붙인다', () => {
    assert.equal(formatPeriod(prize), '2026.08.19 ~ 10.31');
    assert.equal(
        formatPeriod({
            startsAt: '2026-12-20T00:00:00+09:00',
            endsAt: '2027-01-05T23:59:59+09:00',
        }),
        '2026.12.20 ~ 2027.01.05',
    );
});

test('옛 주소는 쿼리를 그대로 들고 번호 주소로 넘어간다', () => {
    const state = EVENT.WINNERS_AUTH_STATE;
    assert.deepEqual(LEGACY_PATHS, {
        '/event/prereg': '/event/1',
        '/event/winners': '/event/1/winners',
    });
    assert.equal(legacyForwardUrl('/event/prereg', ''), '/event/1');
    // 카카오 신청·참여 조회 귀환
    assert.equal(legacyForwardUrl('/event/prereg', '?code=abc'), '/event/1?code=abc');
    assert.equal(
        legacyForwardUrl('/event/prereg', '?error=access_denied&error_description=x'),
        '/event/1?error=access_denied&error_description=x',
    );
    // 당첨 확인 귀환과 취소는 당첨자 발표로
    assert.equal(
        legacyForwardUrl('/event/prereg', `?code=abc&state=${state}`),
        `/event/1/winners?code=abc&state=${state}`,
    );
    assert.equal(
        legacyForwardUrl('/event/prereg', `?error=access_denied&state=${state}`),
        `/event/1/winners?error=access_denied&state=${state}`,
    );
    // state 만 있고 코드도 오류도 없으면 로그인 귀환이 아니다
    assert.equal(legacyForwardUrl('/event/prereg', `?state=${state}`), `/event/1?state=${state}`);
    assert.equal(legacyForwardUrl('/event/prereg/', '?code=abc'), '/event/1?code=abc');
    assert.equal(legacyForwardUrl('/event/winners', '?x=1'), '/event/1/winners?x=1');
    assert.equal(legacyForwardUrl('/event/winners/', ''), '/event/1/winners');
});

test('옛 주소가 아니면 넘기지 않는다', () => {
    assert.equal(legacyForwardUrl('/event/booth', '?c=x'), null);
    assert.equal(legacyForwardUrl('/event', '?code=abc'), null);
    assert.equal(legacyForwardUrl('/event/1', '?code=abc'), null);
    assert.equal(legacyForwardUrl('/', ''), null);
});

test('canonical 은 끝 슬래시를 떼고 옛 주소면 새 주소를 가리킨다', () => {
    assert.equal(canonicalPath('/'), '/');
    assert.equal(canonicalPath('/event/'), '/event');
    assert.equal(canonicalPath('/event/1'), '/event/1');
    assert.equal(canonicalPath('/event/prereg'), '/event/1');
    assert.equal(canonicalPath('/event/prereg/'), '/event/1');
    assert.equal(canonicalPath('/event/winners'), '/event/1/winners');
    assert.equal(canonicalPath('/event/booth'), '/event/booth');
});

test('공개 이벤트마다 상세 화면이, 당첨자 발표가 있는 이벤트마다 발표 화면이 등록돼 있다', () => {
    // app/event/_details/index.js 는 JSX 화면을 불러오므로 등록 번호만 소스에서 읽는다
    const source = readFileSync(new URL('../app/event/_details/index.js', import.meta.url), 'utf8');
    const body = source.slice(source.indexOf('export const DETAILS'));
    const registered = [...body.matchAll(/^\s+(\d+):\s*\{([^}]*)\}/gm)].map((m) => ({
        no: Number(m[1]),
        hasWinners: /\bWinners\b/.test(m[2]),
    }));
    assert.deepEqual(
        registered.map((r) => r.no),
        EVENTS.filter((e) => e.listed).map((e) => e.no),
    );
    assert.deepEqual(
        registered.filter((r) => r.hasWinners).map((r) => r.no),
        EVENTS.filter((e) => e.hasWinners).map((e) => e.no),
    );
});

test('목록 스냅샷은 종료 여부나 한국 날짜가 바뀔 때만 달라지고, 풀면 남은 날이 붙은 두 구역이 된다', () => {
    const noon = boardSnapshot(at('2026-10-28T12:00:00+09:00'));
    assert.equal(boardSnapshot(at('2026-10-28T23:59:59+09:00')), noon);
    assert.notEqual(boardSnapshot(at('2026-10-29T00:00:00+09:00')), noon);
    const open = boardFromSnapshot(noon);
    assert.deepEqual(nos(open.ongoing), [1]);
    assert.equal(open.ongoing[0].daysLeft, 3);
    assert.deepEqual(open.ended, []);
    // 종료일 밤 — 날짜는 같아도 종료 시각을 넘으면 스냅샷이 달라진다
    const lastNight = boardSnapshot(at('2026-10-31T23:59:59+09:00'));
    const justAfter = boardSnapshot(at('2026-10-31T23:59:59.001+09:00'));
    assert.notEqual(lastNight, justAfter);
    assert.equal(boardFromSnapshot(lastNight).ongoing[0].daysLeft, 0);
    assert.deepEqual(nos(boardFromSnapshot(justAfter).ended), [1]);
    assert.deepEqual(boardFromSnapshot(justAfter).ongoing, []);
});
