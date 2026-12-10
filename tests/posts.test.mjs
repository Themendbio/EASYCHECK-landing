// 소식 글 파일의 읽기·검증·마크다운 변환과 글에서 나오는 주소·앞뒤 글·소식 줄을 검사한다.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { renderMarkdown } from '../lib/posts/markdown.js';
import { collectPosts, parsePost } from '../lib/posts/parse.js';
import { assertNewsRoute } from '../lib/posts/news-route.js';
import { adjacentPosts, getPosts, postPath, postRows } from '../lib/posts/index.js';

const ok = `---\ntitle: 시험 글\ncategory: 뉴스\ndate: 2026-12-01\n---\n본문 **강조**\n`;

test('머리말과 본문을 읽어 글 하나로 만든다', () => {
    const post = parsePost('sample', ok);
    assert.deepEqual(
        {
            slug: post.slug,
            title: post.title,
            category: post.category,
            date: post.date,
            coverFit: post.coverFit,
        },
        {
            slug: 'sample',
            title: '시험 글',
            category: '뉴스',
            date: '2026-12-01',
            coverFit: 'cover',
        },
    );
    assert.equal(post.body.trim(), '본문 **강조**');
});

test('필수 값이 없거나 모르는 값·분류·행동 영역·그림이면 빌드를 멈춘다', () => {
    const bad = {
        '머리말 없음': '본문만',
        '제목 없음': ok.replace('title: 시험 글\n', ''),
        '모르는 키': ok.replace('date:', 'author: x\ndate:'),
        '모르는 분류': ok.replace('뉴스', '공지'),
        '날짜 형식': ok.replace('2026-12-01', '2026.12'),
        '없는 날짜': ok.replace('2026-12-01', '2026-02-30'),
        '모르는 행동 영역': ok.replace('date:', 'action: nope\ndate:'),
        '그림 맞춤 값': ok.replace('date:', 'coverFit: wide\ndate:'),
        '대체 글 없는 그림': ok.replace('date:', 'cover: /images/a.webp\ndate:'),
        '번호 없이 역할만': ok.replace('date:', 'role: guide\ndate:'),
        '빈 본문': ok.replace('본문 **강조**\n', ''),
    };
    for (const [name, source] of Object.entries(bad)) {
        assert.throws(() => parsePost('x', source), /^Error: content\/posts\/x\.md: /, name);
    }
    assert.throws(() => parsePost('Bad_Name', ok), /content\/posts\/Bad_Name\.md: /); // 글 이름은 ^[a-z0-9-]+$
    const withCover = ok.replace('date:', 'cover: /images/none.webp\ncoverAlt: 그림\ndate:');
    assert.throws(() => parsePost('x', withCover, { coverExists: () => false }), /none\.webp/);
});

const events = [
    { no: 1, listed: true, hasWinners: true },
    { no: 2, listed: false, hasWinners: false },
];
const eventPostSource = (date, role, no = 1) =>
    ok.replace('2026-12-01', date).replace('date:', `event: ${no}\nrole: ${role}\ndate:`);

test('글은 날짜 최신순이고 이벤트 글은 공개된 번호·역할마다 하나뿐이다', () => {
    const posts = collectPosts(
        [
            { slug: 'old', source: eventPostSource('2026-08-19', 'guide') },
            { slug: 'news', source: ok },
            { slug: 'mid', source: eventPostSource('2026-11-04', 'winners') },
        ],
        { events },
    );
    assert.deepEqual(
        posts.map((p) => p.slug),
        ['news', 'mid', 'old'],
    );
    const dup = [
        { slug: 'a', source: eventPostSource('2026-08-19', 'guide') },
        { slug: 'b', source: eventPostSource('2026-08-20', 'guide') },
    ];
    assert.throws(() => collectPosts(dup, { events }), /content\/posts\/b\.md: /);
    assert.throws(
        () =>
            collectPosts([{ slug: 'a', source: eventPostSource('2026-12-04', 'guide', 2) }], {
                events,
            }),
        /content\/posts\/a\.md: /,
    ); // 공개되지 않은 이벤트
    assert.throws(
        () =>
            collectPosts([{ slug: 'a', source: eventPostSource('2026-12-04', 'guide', 9) }], {
                events,
            }),
        /content\/posts\/a\.md: /,
    ); // 없는 번호
});

test('표·목록·접는 안내를 HTML 로 바꾸고 바깥 링크만 새 탭으로 연다', () => {
    const html = renderMarkdown(
        '| 등수 | 경품 |\n| --- | --- |\n| 1등 | 워치 |\n\n<details>\n<summary>유의사항</summary>\n\n- 하나\n- [방침](/policy/privacy)\n\n</details>\n\n[설치](https://play.google.com/store/apps/details?id=x)\n',
    );
    assert.match(html, /<table>[\s\S]*<td>1등<\/td>/);
    assert.match(html, /<details>\s*<summary>유의사항<\/summary>[\s\S]*<li>하나<\/li>/);
    assert.match(html, /<a href="\/policy\/privacy">방침<\/a>/);
    assert.match(
        html,
        /<a href="https:\/\/play\.google\.com\/store\/apps\/details\?id=x" target="_blank" rel="noopener noreferrer">설치<\/a>/,
    );
});

test('주소·앞뒤 글·소식 줄이 글에서 나온다', () => {
    const posts = getPosts();
    for (const post of posts) {
        const expected =
            post.role === 'guide'
                ? `/event/${post.event}`
                : post.role === 'winners'
                  ? `/event/${post.event}/winners`
                  : `/easycheck/news/${post.slug}`;
        assert.equal(postPath(post), expected);
    }
    posts.forEach((post, i) => {
        assert.equal(adjacentPosts(post).newer?.slug, posts[i - 1]?.slug);
        assert.equal(adjacentPosts(post).older?.slug, posts[i + 1]?.slug);
    });
    assert.deepEqual(
        postRows(),
        posts.map((p) => ({
            date: p.date.slice(0, 7).replace('-', '.'),
            tag: p.category,
            title: p.title,
            image: p.cover ?? '/assets/easycheck_watch.jpg',
            fit: p.coverFit === 'contain',
            link: postPath(p),
        })),
    );
});

test('뉴스 글이 있으면 뉴스 주소 화면이 있어야 한다', () => {
    const news = getPosts().filter((p) => !p.event);
    if (news.length === 0) return;
    assert.ok(
        existsSync('app/(post)/easycheck/news/[slug]/page.js'),
        '뉴스 글을 처음 올릴 때는 README 의 "소식 글 올리기"대로 뉴스 주소 화면을 함께 넣는다',
    );
});

test('뉴스 글이 있는데 뉴스 주소 화면이 없으면 빌드를 멈춘다', () => {
    const news = [{ slug: 'first-news' }];
    assert.throws(
        () => assertNewsRoute(news, false),
        /^Error: content\/posts\/first-news\.md: .*README.*소식 글 올리기/,
    );
});

test('뉴스 주소 화면이 있으면 뉴스 글이 있어도 멈추지 않는다', () => {
    assert.doesNotThrow(() => assertNewsRoute([{ slug: 'first-news' }], true));
});

test('이벤트 글만 있으면 뉴스 주소 화면이 없어도 멈추지 않는다', () => {
    assert.doesNotThrow(() => assertNewsRoute([{ slug: 'ev', event: 1, role: 'guide' }], false));
});
