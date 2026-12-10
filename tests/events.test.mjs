// 이벤트 목록의 번호와 옛 주소 넘김·canonical 규칙을 검사한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { EVENT } from '../lib/event-config.js';
import {
    EVENTS,
    LEGACY_PATHS,
    canonicalPath,
    eventPath,
    legacyForwardUrl,
    winnersPath,
} from '../lib/events.js';
import { eventPost } from '../lib/posts/index.js';

const at = (iso) => Date.parse(iso);
const nos = (list) => list.map((e) => e.no);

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
    assert.equal(canonicalPath('/event/'), '/easycheck');
    assert.equal(canonicalPath('/event'), '/easycheck');
    assert.equal(canonicalPath('/event/1'), '/event/1');
    assert.equal(canonicalPath('/event/prereg'), '/event/1');
    assert.equal(canonicalPath('/event/prereg/'), '/event/1');
    assert.equal(canonicalPath('/event/winners'), '/event/1/winners');
    assert.equal(canonicalPath('/event/booth'), '/event/booth');
});

test('공개 이벤트마다 안내 글이, 당첨자 발표가 있는 이벤트마다 발표 글이 있다', () => {
    for (const event of EVENTS) {
        assert.equal(Boolean(eventPost(event.no, 'guide')), event.listed, `안내 ${event.no}`);
        assert.equal(Boolean(eventPost(event.no, 'winners')), event.hasWinners, `발표 ${event.no}`);
    }
});

