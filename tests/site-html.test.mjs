// 공개 페이지가 콘텐츠 값을 HTML 에 넣을 때 쓰는 이스케이프·허용 태그·주소 검사(lib/site/html.js)를 직접 확인한다.
import assert from 'node:assert/strict';
import test from 'node:test';
import { esc, richText, safeUrl } from '../lib/site/html.js';

test('esc 는 태그·따옴표·& 를 이스케이프하고 이미 쓴 문자 참조는 두 번 바꾸지 않는다', () => {
    assert.equal(esc('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
    assert.equal(esc('R&D'), 'R&amp;D');
    assert.equal(esc('&amp; &#169; &#xA9;'), '&amp; &#169; &#xA9;');
    assert.equal(esc(null), '');
    assert.equal(esc(undefined), '');
    assert.equal(esc(42), '42');
});

test('richText 는 줄바꿈·강조·class 만 있는 span 만 살리고 나머지 태그는 글자로 보인다', () => {
    assert.equal(richText('a<br>b<br/>c<br />d'), 'a<br>b<br>c<br>d');
    assert.equal(richText('<b>굵게</b> <em>기울임</em>'), '<b>굵게</b> <em>기울임</em>');
    assert.equal(richText('<span class="acc t-2">x</span>'), '<span class="acc t-2">x</span>');
    assert.equal(richText('<span>x</span>'), '<span>x</span>');
    assert.equal(richText('<script>alert(1)</script>'), '&lt;script&gt;alert(1)&lt;/script&gt;');
    assert.equal(richText('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');
    // class 밖의 속성이 붙은 span·속성을 단 b 는 살리지 않고, 짝이 되는 닫는 태그도 글자로 둔다
    assert.equal(
        richText('<span class="a" onclick="x()">y</span>'),
        '&lt;span class=&quot;a&quot; onclick=&quot;x()&quot;&gt;y&lt;/span&gt;',
    );
    assert.equal(
        richText('<b onclick="x()">y</b>'),
        '&lt;b onclick=&quot;x()&quot;&gt;y&lt;/b&gt;',
    );
    // class 값에 따옴표·꺾쇠를 넣어 속성을 빠져나가지 못한다
    assert.doesNotMatch(richText('<span class="a"><script>">x</span>'), /<script/);
});

test('safeUrl 은 사이트 경로·앵커·http(s)·mailto·tel 만 통과시킨다', () => {
    for (const ok of [
        '/easycheck',
        '/#about',
        '#contact',
        'https://themendbio.com/',
        'http://example.com/a?b=1',
        'mailto:hello@example.com',
        'tel:+82-2-000-0000',
    ]) {
        assert.equal(safeUrl(ok), ok, ok);
    }
    assert.equal(safeUrl('  /cardios  '), '/cardios');
    assert.equal(safeUrl('/a?x=1&y="2"'), '/a?x=1&amp;y=&quot;2&quot;');
});

test('safeUrl 은 스크립트·데이터 주소와 빈 값을 # 으로 바꾼다', () => {
    for (const bad of [
        'javascript:alert(1)',
        'JavaScript:alert(1)',
        ' javascript:alert(1)',
        'data:text/html,<script>alert(1)</script>',
        'vbscript:msgbox(1)',
        'ftp://example.com',
        'example.com',
        '',
        null,
        undefined,
    ]) {
        assert.equal(safeUrl(bad), '#', String(bad));
    }
});

test('safeUrl 은 다른 도메인으로 가는 // · /\\ 형태 주소를 사이트 경로로 보지 않는다', () => {
    for (const bad of [
        '//evil.example',
        '//evil.example/path',
        '/\\evil.example',
        '\\\\evil.example',
        // 브라우저는 주소 안의 탭·줄바꿈을 지우므로 '//evil.example' 로 읽힌다
        '/\t/evil.example',
        '/\n/evil.example',
    ]) {
        assert.equal(safeUrl(bad), '#', bad);
    }
    // 문자 참조로 쓴 '/'·'\\'·탭은 & 를 &amp; 로 바꿔 글자 그대로 두므로 브라우저가 다른 도메인으로 해독하지 않는다
    for (const ent of [
        '/&#47;evil.example/x',
        '/&#x2f;evil.example/x',
        '/&sol;evil.example/x',
        '/&#92;evil.example/x',
        '/&Tab;/evil.example',
        '/&NewLine;/evil.example',
    ]) {
        assert.equal(safeUrl(ent), ent.replace(/&/g, '&amp;'), ent);
    }
});
