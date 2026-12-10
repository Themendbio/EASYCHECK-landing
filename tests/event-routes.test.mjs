// 옛 주소의 넘김 페이지와 사이트맵이 번호 주소 규칙을 실제로 따르는지 검사한다(카카오 로그인 귀환이 여기에 달려 있다).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const events = require('../lib/events.js');

function load(path, mocks, globals = {}) {
    const source = readFileSync(new URL(path, import.meta.url), 'utf8');
    const compiled = ts.transpileModule(source, {
        compilerOptions: {
            jsx: ts.JsxEmit.ReactJSX,
            module: ts.ModuleKind.CommonJS,
            allowJs: true,
        },
        fileName: 'module.jsx',
    }).outputText;
    const mod = { exports: {} };
    runInNewContext(compiled, {
        exports: mod.exports,
        require: (name) => mocks[name] ?? require(name),
        ...globals,
    });
    return mod.exports;
}

// 넘김 컴포넌트를 주어진 주소에서 그리고, 마운트 effect 가 부른 location.replace 대상을 돌려준다
function forwardFrom(pathname, search, to) {
    const replaced = [];
    const { LegacyForward } = load(
        '../app/event/_details/forward.js',
        {
            react: { ...React, useEffect: (effect) => effect() },
            '../../../lib/events': events,
        },
        { window: { location: { pathname, search, replace: (url) => replaced.push(url) } } },
    );
    const html = renderToStaticMarkup(LegacyForward({ to }));
    return { replaced, html };
}

test('옛 주소의 넘김 페이지는 쿼리를 들고 번호 주소로 바꿔 연다', () => {
    const entry = forwardFrom('/event/prereg', '?code=abc', '/event/1');
    assert.deepEqual(entry.replaced, ['/event/1?code=abc']);
    assert.match(entry.html, /href="\/event\/1"/);
    assert.deepEqual(forwardFrom('/event/prereg', '?code=abc&state=winners', '/event/1').replaced, [
        '/event/1/winners?code=abc&state=winners',
    ]);
    assert.deepEqual(forwardFrom('/event/winners', '', '/event/1/winners').replaced, [
        '/event/1/winners',
    ]);
});

test('옛 주소 두 곳에 넘김 페이지가 남아 있고 각자 자기 새 주소를 가리킨다', () => {
    for (const [legacy, target] of Object.entries(events.LEGACY_PATHS)) {
        const rendered = [];
        const page = load(`../app${legacy}/page.js`, {
            '../../../lib/events': events,
            '../_details/forward': { LegacyForward: (props) => rendered.push(props) && null },
        });
        renderToStaticMarkup(page.default());
        // vm 문맥에서 만든 객체라 값으로 비교한다
        assert.equal(rendered.length, 1, legacy);
        assert.equal(rendered[0].to, target, legacy);
    }
});

const sitemapPaths = () => {
    const sitemap = load('../app/sitemap.js', {
        '../lib/posts': require('../lib/posts/index.js'),
    });
    return Array.from(sitemap.default(), (entry) => new URL(entry.url).pathname);
};

test('사이트맵에는 글의 주소가 오르고 목록·옛 주소·QR 전용 주소는 없다', () => {
    const paths = sitemapPaths();
    assert.ok(paths.includes('/event/1'));
    assert.ok(paths.includes('/event/1/winners'));
    assert.ok(!paths.includes('/event'));
    assert.deepEqual(
        paths.filter((p) => /^\/event\/(2|booth|prereg|winners)/.test(p)),
        [],
    );
});

test('/event 는 EASYCHECK 소식 란으로 넘기고 스크립트 없이도 갈 링크를 남긴다', () => {
    const entry = forwardFrom('/event', '?utm=x', events.EVENT_LIST_FORWARD);
    assert.deepEqual(entry.replaced, ['/easycheck#news']);
    assert.match(entry.html, /href="\/easycheck#news"/);
    const rendered = [];
    const page = load('../app/event/page.js', {
        '../../lib/events': events,
        './_details/forward': { LegacyForward: (props) => rendered.push(props) && null },
    });
    renderToStaticMarkup(page.default());
    assert.equal(rendered[0].to, '/easycheck#news');
    assert.equal(rendered[0].message, 'EASYCHECK 소식으로 이동 중입니다.');
});

test('사이트맵에는 회사 홈·CARDIOS·EASYCHECK 의 한국어·영문 주소와 정책 주소가 오른다', () => {
    const paths = sitemapPaths();
    for (const path of [
        '/',
        '/easycheck',
        '/cardios',
        '/en',
        '/en/easycheck',
        '/en/cardios',
        '/policy/privacy',
        '/policy/account-deletion',
    ]) {
        assert.ok(paths.includes(path), path);
    }
    assert.equal(new Set(paths).size, paths.length);
});
