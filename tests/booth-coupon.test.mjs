// 부스 쿠폰 페이지의 화면 결정(boothView)과 KST 날짜 표기(formatKstDate)를 검사한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
    boothView,
    formatKstDate,
    formatKstDotDate,
    formatKstFullDate,
    isBoothResponse,
    parseBoothReturn,
} from '../lib/booth-coupon.js';

const FREE = '2027-01-17T23:59:59+09:00';
const JOIN = '2027-01-31T23:59:59+09:00';
const res = (status, extra = {}) => ({
    status,
    nickname: '홍길동',
    bonus_days: 30,
    free_until: FREE,
    join_by: JOIN,
    ...extra,
});
const ok = { hasCode: true, failed: false };

test('formatKstDate: KST 오프셋 시각', () => {
    assert.equal(formatKstDate('2027-01-31T23:59:59+09:00'), '1월 31일');
});

test('formatKstDate: UTC 시각은 KST 날짜로 바뀐다', () => {
    assert.equal(formatKstDate('2027-01-17T03:00:00Z'), '1월 17일');
});

test('formatKstDate: UTC 15:00 은 KST 다음 날 0시', () => {
    assert.equal(formatKstDate('2027-01-17T15:00:00Z'), '1월 18일');
    assert.equal(formatKstDate('2027-01-17T14:59:59Z'), '1월 17일');
    assert.equal(formatKstDate('2026-12-31T15:00:00Z'), '1월 1일');
});

test('formatKstDate: 비었거나 잘못된 값은 빈 문자열', () => {
    assert.equal(formatKstDate(null), '');
    assert.equal(formatKstDate(undefined), '');
    assert.equal(formatKstDate('nope'), '');
});

test('boothView: 응답 전에는 idle', () => {
    assert.equal(boothView(null, ok), 'idle');
});

test('boothView: 서버 상태가 그대로 화면이 된다', () => {
    for (const s of [
        'registered',
        'activated',
        'subscribed',
        'expired',
        'closed',
        'invalid_code',
    ]) {
        assert.equal(boothView(res(s), ok), s);
    }
});

test('boothView: c 가 없으면 invalid_code (응답·실패 여부와 무관)', () => {
    assert.equal(boothView(null, { hasCode: false, failed: false }), 'invalid_code');
    assert.equal(boothView(res('registered'), { hasCode: false, failed: false }), 'invalid_code');
    assert.equal(boothView(null, { hasCode: false, failed: true }), 'invalid_code');
});

test('boothView: 통신·SDK 실패는 error', () => {
    assert.equal(boothView(null, { hasCode: true, failed: true }), 'error');
    assert.equal(boothView(res('registered'), { hasCode: true, failed: true }), 'error');
});

test('boothView: 모르는 상태는 error', () => {
    assert.equal(boothView(res('weird'), ok), 'error');
    assert.equal(boothView({}, ok), 'error');
});

test('boothView: 날짜가 필요한 상태에 날짜가 없으면 error', () => {
    assert.equal(boothView(res('registered', { join_by: null }), ok), 'error');
    assert.equal(boothView(res('activated', { free_until: null }), ok), 'error');
    assert.equal(
        boothView(res('subscribed', { free_until: null, join_by: null }), ok),
        'subscribed',
    );
});

test('parseBoothReturn: c 만 있으면 처음 진입', () => {
    assert.deepEqual(parseBoothReturn('?c=X'), {
        boothCode: 'X',
        pendingCode: null,
        returned: false,
    });
});

test('parseBoothReturn: code 와 state 가 있으면 state 가 부스 코드', () => {
    assert.deepEqual(parseBoothReturn('?code=K&state=X'), {
        boothCode: 'X',
        pendingCode: 'K',
        returned: true,
    });
});

test('parseBoothReturn: state 가 없거나 비면 부스 코드·인가 코드 모두 없음', () => {
    assert.deepEqual(parseBoothReturn('?code=K'), {
        boothCode: null,
        pendingCode: null,
        returned: true,
    });
    assert.deepEqual(parseBoothReturn('?code=K&state='), {
        boothCode: null,
        pendingCode: null,
        returned: true,
    });
});

test('parseBoothReturn: 동의 취소는 부스 코드만 남긴다', () => {
    assert.deepEqual(parseBoothReturn('?error=access_denied&state=X'), {
        boothCode: 'X',
        pendingCode: null,
        returned: true,
    });
});

test('parseBoothReturn: 아무것도 없으면 부스 코드 없음', () => {
    assert.deepEqual(parseBoothReturn(''), { boothCode: null, pendingCode: null, returned: false });
});

test('isBoothResponse: 객체만 응답으로 인정', () => {
    assert.equal(isBoothResponse(res('registered')), true);
    assert.equal(isBoothResponse({}), true);
    for (const bad of [null, undefined, 'ok', 1, true, []])
        assert.equal(isBoothResponse(bad), false);
});

test('boothView: 기한 없는 expired 는 이미 쓴 쿠폰(used)', () => {
    assert.equal(boothView(res('expired', { join_by: null }), ok), 'used');
    assert.equal(boothView(res('expired'), ok), 'expired');
});

test('formatKstDotDate: 두 자리 월.일, KST 기준', () => {
    assert.equal(formatKstDotDate('2027-01-31T23:59:59+09:00'), '01.31');
    assert.equal(formatKstDotDate('2026-12-05T15:00:00Z'), '12.06');
    assert.equal(formatKstDotDate(''), '');
    assert.equal(formatKstDotDate('nope'), '');
});

test('formatKstFullDate: 해를 붙인다', () => {
    assert.equal(formatKstFullDate('2027-01-31T23:59:59+09:00'), '2027년 1월 31일');
    assert.equal(formatKstFullDate('2026-12-31T15:00:00Z'), '2027년 1월 1일');
    assert.equal(formatKstFullDate(null), '');
});
