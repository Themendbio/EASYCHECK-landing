// 경품 이벤트 안내·당첨자 발표 두 글의 머리말·본문이 설정값과 맞는지 검사한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { EVENT } from '../lib/event-config.js';
import { ACTION_NAMES } from '../lib/posts/actions.js';
import { eventPost, postPath } from '../lib/posts/index.js';
import { renderMarkdown } from '../lib/posts/markdown.js';

const guide = eventPost(1, 'guide');
const winners = eventPost(1, 'winners');
const prizeRow = (p) => `| ${p.rank}등 | ${p.name} | ${p.count}명 |`;
const total = EVENT.PRIZES.reduce((sum, p) => sum + p.count, 0);

test('두 글의 제목·주소·행동 영역·대표 그림', () => {
    assert.deepEqual(
        [guide.title, postPath(guide), guide.action, guide.date],
        ['EASYCHECK 경품 이벤트', '/event/1', 'prereg-apply', '2026-08-19'],
    );
    assert.deepEqual(
        [winners.title, postPath(winners), winners.action, winners.date],
        ['EASYCHECK 경품 이벤트 당첨자 발표', '/event/1/winners', 'prereg-winners', '2026-11-04'],
    );
    for (const post of [guide, winners]) {
        assert.deepEqual(
            [post.category, post.cover, post.coverFit],
            ['이벤트', '/images/event-prizes-illustration.webp', 'contain'],
        );
    }
});

test('글에 적은 마감·발표일·경품·스토어 주소가 설정값과 같다', () => {
    for (const post of [guide, winners]) {
        assert.ok(post.body.includes(`총 ${total}명`));
        for (const prize of EVENT.PRIZES)
            assert.ok(post.body.includes(prizeRow(prize)), prize.name);
    }
    for (const value of [EVENT.DEADLINE_LABEL, EVENT.ANNOUNCEMENT_LABEL, EVENT.PLAY_STORE_URL])
        assert.ok(guide.body.includes(value), value);
});

test('유의사항 11개 항목과 개인정보처리방침 링크가 본문에 남는다', () => {
    const html = renderMarkdown(guide.body);
    const terms = html.match(/<details>[\s\S]*?<\/details>/)[0];
    assert.match(terms, /<summary>이벤트 유의사항<\/summary>/);
    assert.equal(terms.match(/<li>/g).length, 11);
    assert.match(terms, /<a href="\/policy\/privacy">개인정보처리방침<\/a>/);
    const announced = renderMarkdown(winners.body);
    assert.match(announced, /명단은 공개하지 않습니다/);
    assert.match(announced, /<a href="\/policy\/privacy">개인정보처리방침<\/a>/);
});

test('행동 영역 이름표와 부품 등록표가 같다', () => {
    const source = readFileSync(
        new URL('../components/post/actions/index.js', import.meta.url),
        'utf8',
    );
    const registered = [
        ...source.slice(source.indexOf('export const ACTIONS')).matchAll(/'([a-z-]+)':/g),
    ].map((m) => m[1]);
    assert.deepEqual(registered.sort(), [...ACTION_NAMES].sort());
});
