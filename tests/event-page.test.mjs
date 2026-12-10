// 게시글 행동 영역의 경품 이벤트 신청·현황 부품 표시 분기를 모의 인증 상태로 렌더링해 신청·마감 회귀를 검사한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';
import { EVENT } from '../lib/event-config.js';

const require = createRequire(import.meta.url);
const source = readFileSync(
    new URL('../components/post/actions/prereg-apply.jsx', import.meta.url),
    'utf8',
);
const compiled = ts.transpileModule(source, {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, allowJs: true },
    fileName: 'page.jsx',
}).outputText;

function render({
    phase = 'idle',
    status = null,
    closed = false,
    ready = true,
    error = false,
    cancelled = false,
    effects = false,
    search = '',
} = {}) {
    const states = [phase, status, cancelled];
    const calls = [];
    const sets = [];
    const replaced = [];
    const fetched = [];
    const pageModule = { exports: {} };
    const mocks = {
        react: {
            ...React,
            useState: () => [states.shift(), (value) => sets.push(value)],
            useEffect: effects ? (fn) => fn() : () => {},
        },
        'next/link': {
            default: ({ children, ...props }) => React.createElement('a', props, children),
        },
        '../../../lib/event-config': { EVENT },
        '../../../lib/events': require('../lib/events.js'),
        '../../../hooks/useEventClosed': { useEventClosed: () => closed },
        '../../../hooks/useKakaoSdk': { useKakaoSdk: () => ({ ready, error }) },
        '../../icons': { IconPlay: () => null },
        './action.module.css': {
            default: new Proxy({}, { get: (_, name) => String(name) }),
        },
        './parts': { KakaoMark: () => null, CheckMark: () => null },
    };
    runInNewContext(compiled, {
        exports: pageModule.exports,
        require: (name) => mocks[name] ?? require(name),
        window: {
            location: { origin: 'https://example.test', search },
            history: { replaceState: (_state, _title, url) => replaced.push(url) },
            Kakao: { Auth: { authorize: (input) => calls.push(input) } },
        },
        fetch: (url, init) => {
            fetched.push({ url, init });
            return Promise.resolve({ ok: true, json: async () => ({}) });
        },
        document: { getElementById: () => null },
        URLSearchParams,
        Intl,
        Date,
    });
    const tree = pageModule.exports.default();
    const buttons = [];
    function visit(node) {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) {
            node.forEach(visit);
            return;
        }
        if (node.type === 'button') buttons.push(node);
        visit(node.props?.children);
    }
    visit(tree);
    return { html: renderToStaticMarkup(tree), buttons, calls, sets, replaced, fetched };
}

test('신청 전의 신청 버튼과 참여 조회는 실제 카카오 리다이렉트로 연결된다', () => {
    const { html, buttons, calls } = render();
    assert.match(html, /10\.31/);
    assert.match(html, /11\.04/);
    assert.doesNotMatch(html, /기간 연장|재신청/);
    const enabled = buttons.filter((b) => !b.props.disabled);
    assert.equal(enabled.length, 2);
    enabled.forEach((b) => b.props.onClick());
    assert.equal(calls.length, 2);
    // 카카오 콘솔에 등록된 귀환 주소는 번호 주소로 옮긴 뒤에도 그대로다
    assert.ok(calls.every((c) => c.redirectUri === 'https://example.test/event/prereg'));
    assert.doesNotMatch(html, /종료된 이벤트/);
});

test('SDK 로딩 및 API 확인 중에는 중복 신청과 조회를 비활성화한다', () => {
    for (const state of [{ ready: false }, { phase: 'loading' }]) {
        assert.ok(render(state).buttons.every((b) => b.props.disabled));
    }
});

test('신청 확인 이후에는 앱 설치를 안내하고 응모 확정은 서버 응답으로만 표시한다', () => {
    const pending = render({ phase: 'done', status: { registered: true, entry_confirmed: false } });
    assert.match(pending.html, /이벤트 신청이 확인되었습니다\./);
    assert.match(pending.html, /Google Play에서 앱 설치/);
    assert.doesNotMatch(pending.html, /추첨 대상이 되었습니다/);
    const confirmed = render({
        phase: 'done',
        status: { registered: true, entry_confirmed: true },
    });
    assert.match(confirmed.html, /앱 가입과 기본 정보 입력이 확인되어 추첨 대상이 되었습니다\./);
});

test('마감 후 신규 신청은 닫고 기존 참여 현황 조회를 유지한다', () => {
    const { html, buttons } = render({ closed: true });
    assert.doesNotMatch(html, />카카오로 신청하기</);
    assert.match(html, /이벤트 신청이 마감되었습니다/);
    assert.match(html, /종료된 이벤트/);
    assert.equal(buttons.filter((b) => !b.props.disabled).length, 1);
});

test('마감 전 조회 결과가 오래됐으면 탈락으로 단정하지 않고 다시 확인을 안내한다', () => {
    const { html } = render({
        closed: true,
        phase: 'done',
        status: { registered: true, entry_confirmed: false, closed: false },
    });
    assert.match(html, /내 참여 현황 다시 확인/);
    assert.doesNotMatch(html, /추첨 대상에 포함되지 않았습니다/);
    const refreshed = render({
        phase: 'done',
        status: { registered: true, entry_confirmed: false, closed: true },
    });
    assert.match(refreshed.html, /추첨 대상에 포함되지 않았습니다/);
});

test('당첨·취소·오류 안내를 유지한다', () => {
    const winner = render({
        phase: 'done',
        status: { registered: true, entry_confirmed: true, prize_rank: 1, nickname: '<test>' },
    });
    assert.match(winner.html, /1등에 당첨되었습니다/);
    assert.match(winner.html, /&lt;test&gt;/);
    assert.match(winner.html, /카카오톡 채널 추가/);
    assert.match(render({ cancelled: true }).html, /로그인 동의를 취소/);
    assert.match(render({ error: true, ready: false }).html, /로그인 화면을 불러오지 못/);
    assert.match(render({ phase: 'error' }).html, /다시 시도하기/);
});

test('마감 후에는 당첨자 발표 페이지로 안내하고, 당첨자에게 수령 안내 위치를 알려 준다', () => {
    const idle = render({ closed: true });
    assert.match(idle.html, /href="\/event\/1\/winners"/);
    assert.match(idle.html, /당첨 확인하기/);
    const winner = render({
        closed: true,
        phase: 'done',
        status: { registered: true, entry_confirmed: true, closed: true, prize_rank: 2 },
    });
    assert.match(winner.html, /2등에 당첨되었습니다/);
    assert.match(winner.html, /href="\/event\/1\/winners"/);
    assert.doesNotMatch(winner.html, /가입 시 등록한 연락처로 전달/);
});

test('카카오에서 코드를 들고 돌아오면 주소에서 코드를 지우고 서버에 한 번 보낸다', async () => {
    const run = render({ effects: true, search: '?code=abc' });
    assert.deepEqual(run.replaced, ['/event/1']);
    assert.equal(run.fetched.length, 1);
    assert.equal(run.fetched[0].url, `${EVENT.API_BASE}/events/prereg`);
    assert.deepEqual(JSON.parse(run.fetched[0].init.body), {
        code: 'abc',
        redirect_uri: 'https://example.test/event/prereg',
    });
});

test('동의를 취소하고 돌아오면 서버에 보내지 않고 주소만 정리한다', () => {
    const run = render({ effects: true, search: '?error=access_denied' });
    assert.deepEqual(run.replaced, ['/event/1']);
    assert.equal(run.fetched.length, 0);
});

test('코드 없이 열면 주소도 서버도 건드리지 않는다', () => {
    const run = render({ effects: true, search: '' });
    assert.deepEqual([run.replaced, run.fetched], [[], []]);
});
