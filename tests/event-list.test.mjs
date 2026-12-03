// 이벤트 목록 화면이 진행 중/종료 두 구역과 카드의 상태 표시를 맞게 그리는지 모의 시각으로 검사한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { boardFromSnapshot, boardSnapshot } from '../lib/events.js';

const require = createRequire(import.meta.url);
const source = readFileSync(new URL('../app/event/page.js', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, allowJs: true },
    fileName: 'page.jsx',
}).outputText;

function render(nowIso) {
    const board = boardFromSnapshot(boardSnapshot(Date.parse(nowIso)));
    const pageModule = { exports: {} };
    const mocks = {
        react: { ...React, useEffect: () => {} },
        'next/link': {
            default: ({ children, ...props }) => React.createElement('a', props, children),
        },
        '../../hooks/useEventClosed': { useEventBoard: () => board },
        '../../lib/events': require('../lib/events.js'),
        '../../components/footer': { Footer: () => null },
        '../../components/icons': { IconChevronRight: () => null, IconClock: () => null },
    };
    runInNewContext(compiled, {
        exports: pageModule.exports,
        require: (name) => mocks[name] ?? require(name),
    });
    return renderToStaticMarkup(pageModule.exports.default());
}

test('지금(12/4)은 진행 중이 비어 있고 종료 구역에 경품 이벤트와 당첨자 발표가 있다', () => {
    const html = render('2026-12-04T12:00:00+09:00');
    assert.match(html, /진행 중인 이벤트가 없습니다\./);
    assert.match(html, /aria-label="진행 중 이벤트 0개"/);
    assert.match(html, /aria-label="종료된 이벤트 1개"/);
    assert.match(html, /href="\/event\/1"/);
    assert.match(html, /EASYCHECK 경품 이벤트/);
    assert.match(html, /2026\.08\.19 ~ 10\.31/);
    // '종료'는 구역 제목에만 있고 카드에 다시 붙이지 않는다
    assert.equal(html.match(/>종료</g)?.length, 1);
    assert.match(html, /href="\/event\/1\/winners"[^>]*>당첨자 발표/);
    assert.doesNotMatch(html, /D-\d|오늘 종료/);
});

test('번호는 화면에 보이지 않고 비공개 이벤트(부스 쿠폰)는 목록에 없다', () => {
    const html = render('2026-12-04T12:00:00+09:00');
    assert.doesNotMatch(html, /No\.|\d번|#\d|전시|쿠폰|booth|\/event\/2/);
});

test('진행 중인 이벤트는 남은 날을 보여 주고 당첨자 발표 버튼이 없다', () => {
    const html = render('2026-10-28T12:00:00+09:00');
    assert.match(html, /aria-label="진행 중 이벤트 1개"/);
    assert.match(html, /D-3/);
    assert.match(html, /href="\/event\/1"/);
    assert.doesNotMatch(html, /진행 중인 이벤트가 없습니다|당첨자 발표|종료된 이벤트|>종료</);
});

test('종료일 당일은 오늘 종료로 적는다', () => {
    const html = render('2026-10-31T09:00:00+09:00');
    assert.match(html, /오늘 종료/);
    assert.doesNotMatch(html, /D-0/);
});
