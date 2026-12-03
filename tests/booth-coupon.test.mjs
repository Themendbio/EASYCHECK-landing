// 부스 쿠폰 페이지의 화면 결정(boothView)과 KST 날짜 표기(formatKstDate)를 검사한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { boothView, formatKstDate } from '../lib/booth-coupon.js';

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
