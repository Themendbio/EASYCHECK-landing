// 게시글 양식이 그림·요약·행동 영역 유무와 앞뒤 글에 따라 같은 틀로 그려지는지 검사한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import * as markdown from '../lib/posts/markdown.js';
import * as posts from '../lib/posts/index.js';

const require = createRequire(import.meta.url);
const source = readFileSync(new URL('../components/post/post-page.jsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, allowJs: true },
    fileName: 'post-page.jsx',
}).outputText;

function render(props) {
    const pageModule = { exports: {} };
    const mocks = {
        'next/link': {
            default: ({ children, ...rest }) => React.createElement('a', rest, children),
        },
        './post.module.css': { default: new Proxy({}, { get: (_, name) => String(name) }) },
        './post-title': { PostTitle: () => null },
        './actions': {
            ACTIONS: { 'prereg-apply': () => React.createElement('div', { 'data-action': '' }) },
        },
        '../../lib/posts/markdown': markdown,
        '../../lib/posts/index': posts,
    };
    runInNewContext(compiled, {
        exports: pageModule.exports,
        require: (name) => mocks[name] ?? require(name),
    });
    const { PostPage } = pageModule.exports;
    return renderToStaticMarkup(React.createElement(PostPage, props));
}

const news = {
    slug: 'sample-news',
    title: '아주 긴 제목이 두 줄을 넘겨도 같은 양식으로 나오는지 보는 시험용 뉴스 글',
    category: '뉴스',
    date: '2026-12-01',
    coverFit: 'cover',
    body: '첫 문단\n\n## 소제목\n\n- 항목\n',
};
const event = {
    ...news,
    slug: 'e',
    category: '이벤트',
    event: 1,
    role: 'guide',
    action: 'prereg-apply',
    summary: '요약',
    cover: '/images/event-prizes-illustration.webp',
    coverAlt: '그림',
    coverFit: 'contain',
};

test('그림·요약·행동 영역이 없는 뉴스 글도 같은 양식으로 그린다', () => {
    const html = render({ post: news, docTitle: 't' });
    assert.match(html, /<a href="\/easycheck#news"[^>]*>[\s\S]*?EASYCHECK 소식/);
    assert.match(html, /<h1[^>]*>아주 긴 제목이/);
    assert.match(html, /<time dateTime="2026-12-01">2026\.12\.01<\/time>/i);
    assert.match(html, /data-cover="false"/);
    assert.match(html, /<h2[^>]*>소제목<\/h2>[\s\S]*<li>항목<\/li>/);
    assert.doesNotMatch(html, /<img|data-action/);
});

test('행동 영역은 제목 뒤·대표 그림 앞에 놓인다', () => {
    const html = render({ post: event, docTitle: 't' });
    const at = (re) => html.search(re);
    assert.ok(at(/<\/h1>/) < at(/data-action/) && at(/data-action/) < at(/<img/));
    assert.match(html, /data-fit="contain"[\s\S]*alt="그림"/);
    assert.match(html, /요약/);
});

test('이전 글·다음 글은 있을 때만 보이고 소식 목록으로 가는 길은 항상 있다', () => {
    const alone = render({ post: news, docTitle: 't' });
    assert.doesNotMatch(alone, /이전 글|다음 글/);
    assert.match(alone, /소식 목록으로/);
    const both = render({
        post: news,
        older: event,
        newer: { ...event, role: 'winners', title: '새 글' },
        docTitle: 't',
    });
    assert.match(both, /href="\/event\/1"[^>]*>[\s\S]*?이전 글/);
    assert.match(both, /href="\/event\/1\/winners"[^>]*>[\s\S]*?다음 글[\s\S]*?새 글/);
});

test('양식에는 글 종류에 따른 분기가 없다', () => {
    const source = readFileSync(
        new URL('../components/post/post-page.jsx', import.meta.url),
        'utf8',
    );
    assert.doesNotMatch(source, /post\.(category|event|role)\s*(===|!==|\?)/);
});
