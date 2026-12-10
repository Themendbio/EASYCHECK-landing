// 회사 홈·CARDIOS·EASYCHECK 공개 페이지(한국어·영문)가 납품 콘텐츠로 빠짐없이 채워지는지, 앱·스토어가 거는 정책 링크와 면책 문구가 남아 있는지 검사한다.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { getContent, pageCss, pageTemplate } from '../lib/site/content.js';
import { OG_IMAGES, pageMetadata } from '../lib/site/meta.js';
import { PAGE_PATH, renderTemplate } from '../lib/site/render.js';

const PAGES = ['home', 'easy', 'cardios'];
const LANGS = ['ko', 'en'];
const content = getContent();
const render = (page, lang) => renderTemplate(pageTemplate(page), content, page, lang);
const each = (check) => PAGES.forEach((page) => LANGS.forEach((lang) => check(page, lang)));

test('여섯 페이지 모두 자리표시가 남지 않게 채워진다', () => {
    each((page, lang) => {
        const html = render(page, lang);
        assert.ok(html.length > 5000, `${page}/${lang}`);
        assert.doesNotMatch(html, /\{\{|\}\}/, `${page}/${lang}`);
        assert.doesNotMatch(html, /(src|href|poster)="(#|)"/, `${page}/${lang} 빈 주소`);
        assert.doesNotMatch(html, /YYYY/, `${page}/${lang} 정해지지 않은 날짜 표기`);
    });
});

test('휴대폰 폭에서는 상단의 문의하기 버튼을 숨기는 보정이 모든 페이지 스타일에 들어간다', () => {
    for (const page of PAGES) {
        assert.match(
            pageCss(page),
            /@media \(max-width:600px\)\{\s*\.hdr \.hdr-r > \.pill\{display:none\}/,
            page,
        );
    }
});

test('페이지와 스타일이 가리키는 그림·영상·글꼴 파일이 모두 저장소에 있다', () => {
    each((page, lang) => {
        const used = `${render(page, lang)}\n${pageCss(page)}`.match(/\/assets\/[\w.-]+/g) ?? [];
        assert.ok(used.length > 0, `${page}/${lang}`);
        for (const file of new Set(used)) {
            assert.ok(
                existsSync(new URL(`../public${file}`, import.meta.url)),
                `${page}/${lang} ${file}`,
            );
        }
    });
});

test('영문 페이지의 내부 링크는 /en 아래로만 가고, 언어 전환은 같은 페이지의 다른 언어로 간다', () => {
    for (const page of PAGES) {
        const ko = render(page, 'ko');
        const en = render(page, 'en');
        const internal = (html) =>
            Array.from(html.matchAll(/href="(\/[^"]*)"/g), (m) => m[1]).filter(
                (href) => !href.startsWith('/assets/'),
            );
        const switchLinks = (html) =>
            Array.from(html.matchAll(/href="([^"]*)" hreflang="(ko|en)"/g), (m) => [m[2], m[1]]);
        // 언어 전환 링크를 뺀 영문 내부 링크는 전부 /en 으로 시작한다
        const enLinks = internal(en.replace(/<div class="lang">[\s\S]*?<\/div>/g, ''));
        assert.ok(enLinks.length > 0, page);
        assert.deepEqual(
            enLinks.filter((href) => !/^\/en(\/|#|$)/.test(href)),
            [],
            page,
        );
        for (const html of [ko, en]) {
            const links = switchLinks(html);
            assert.ok(links.length >= 2, page);
            for (const [lang, href] of links) assert.equal(href, PAGE_PATH[lang][page], page);
        }
        assert.match(ko, /class="on" aria-current="true" href="[^"]*" hreflang="ko"/, page);
        assert.match(en, /class="on" aria-current="true" href="[^"]*" hreflang="en"/, page);
    }
});

test('모든 페이지 푸터가 개인정보처리방침과 계정 삭제 안내로 이어진다', () => {
    each((page, lang) => {
        const html = render(page, lang);
        assert.match(html, /href="https:\/\/themendbio\.com\/policy\/privacy"/, `${page}/${lang}`);
        assert.match(
            html,
            /href="https:\/\/themendbio\.com\/policy\/account-deletion"/,
            `${page}/${lang}`,
        );
    });
});

test('EASYCHECK 페이지는 의료기기가 아니라는 면책 문구와 스토어 링크를 싣는다', () => {
    assert.match(render('easy', 'ko'), /의료기기가 아닌 웰니스 기기/);
    assert.match(render('easy', 'en'), /not a medical device/);
    assert.match(render('home', 'ko'), /의료기기가 아닌 웰니스 기기/);
    for (const lang of LANGS) {
        assert.match(
            render('easy', lang),
            /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.themend\.easycheck"/,
        );
    }
});

test('관리자 편집기의 흔적(관리자 주소·업로드 주소·편집 표시)이 공개 페이지에 없다', () => {
    each((page, lang) => {
        const html = render(page, lang);
        assert.doesNotMatch(
            html,
            /\/admin|\/uploads\/|admin-edit|data-f[ivph]?=/,
            `${page}/${lang}`,
        );
    });
});

test('페이지마다 제목·canonical·언어 연결이 자기 주소로 잡힌다', () => {
    each((page, lang) => {
        const meta = pageMetadata(page, lang);
        assert.ok(meta.title, `${page}/${lang}`);
        assert.equal(meta.alternates.canonical, PAGE_PATH[lang][page]);
        assert.deepEqual(meta.alternates.languages, {
            ko: PAGE_PATH.ko[page],
            en: PAGE_PATH.en[page],
        });
    });
    assert.notEqual(pageMetadata('easy', 'ko').title, pageMetadata('easy', 'en').title);
});

test('이벤트 화면의 상단 메뉴·푸터 정보가 납품 콘텐츠에서 빠짐없이 나온다', async () => {
    const { getChrome } = await import('../lib/site/chrome.js');
    const chrome = getChrome();
    assert.deepEqual(
        chrome.nav.map((item) => item.href),
        ['/#about', '/cardios', '/easycheck', '/#research'],
    );
    assert.ok(chrome.nav.every((item) => item.label));
    assert.deepEqual(
        chrome.policy.map((item) => item.href),
        ['/policy/privacy', '/policy/account-deletion'],
    );
    assert.ok(chrome.policy.every((item) => item.label));
    for (const key of ['name', 'ceo', 'bizno', 'ecomno', 'addr', 'email']) {
        assert.ok(chrome.company[key], `푸터 ${key}`);
    }
    assert.match(chrome.contact.href, /^mailto:.+@/);
    assert.match(chrome.disclaimer, /의료기기가 아닌/);
    for (const src of [chrome.logo, chrome.logoWhite]) {
        assert.ok(existsSync(`public${src}`), src);
    }
});

test('공유 미리보기 그림이 정해진 페이지는 한국어·영문 모두 저장소의 1200×630 그림을 가리킨다', () => {
    assert.ok(OG_IMAGES.easy, 'EASYCHECK 그림');
    each((page, lang) => {
        const meta = pageMetadata(page, lang);
        const image = OG_IMAGES[page];
        if (!image) {
            assert.equal(meta.openGraph.images, undefined, `${page}/${lang}`);
            return;
        }
        assert.ok(existsSync(`public${image}`), image);
        assert.deepEqual(meta.openGraph.images, [{ url: image, width: 1200, height: 630 }]);
        assert.equal(meta.twitter.card, 'summary_large_image', `${page}/${lang}`);
    });
});

const EVENT_HREF = /href="(\/en)?\/event[^"]*"/g;
const newsOf = (html) => html.match(/<ul class="nws">([\s\S]*?)<\/ul>/)[1];
const raw = {
    ...JSON.parse(readFileSync('content/defaults.json', 'utf8')),
    en: JSON.parse(readFileSync('content/defaults.en.json', 'utf8')),
};

test('이벤트로 가는 길은 한국어 EASYCHECK 소식 란의 글 줄뿐이고 상단·푸터 메뉴와 영문 페이지에는 없다', () => {
    const nav = (html, label) =>
        html.match(new RegExp(`<nav aria-label="${label}"[^>]*>([\\s\\S]*?)</nav>`))[1];
    const ko = render('easy', 'ko');
    assert.deepEqual(
        ko.match(EVENT_HREF),
        ['href="/event/1/winners"', 'href="/event/1"'],
        '최신순 두 줄, 그 밖에는 없음',
    );
    // 3건씩 넘기므로 첫 쪽(숨기지 않은 줄)에 있어야 보인다
    assert.match(
        newsOf(ko),
        /<li class="nw on" data-i="0" data-c="이벤트"><a href="\/event\/1\/winners">/,
    );
    assert.match(newsOf(ko), /<li class="nw" data-i="1" data-c="이벤트"><a href="\/event\/1">/);
    for (const row of content.lists.news_easy.items.filter((item) => item.link)) {
        assert.ok(existsSync(`public${row.image}`), row.image);
    }
    for (const page of PAGES) {
        for (const label of ['주요 메뉴', '푸터 메뉴']) {
            assert.doesNotMatch(nav(render(page, 'ko'), label), EVENT_HREF, `${page}/ko ${label}`);
        }
        assert.doesNotMatch(render(page, 'en'), EVENT_HREF, `${page}/en`);
    }
});

test('본문이 없는 소식은 링크가 아닌 줄로 남고 순서와 분류 버튼이 그대로다', () => {
    const ko = render('easy', 'ko');
    const news = newsOf(ko);
    const legacy = raw.lists.news_easy.items;
    assert.equal(legacy.length, 8);
    assert.equal(news.match(/<li class="nw nw-static"/g).length, 8);
    assert.equal(news.match(/<a>/g).length, 8, '주소 없는 줄');
    assert.doesNotMatch(news, /href="#/);
    const titles = [...news.matchAll(/<span class="nw-h">([^<]*)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(
        titles.slice(2),
        legacy.map((item) => item.title),
    );
    const cats = [...ko.match(/<div class="nwf"[\s\S]*?<\/div>/)[0].matchAll(/data-c="([^"]*)"/g)].map(
        (m) => m[1],
    );
    assert.deepEqual(cats, ['all', '이벤트', '뉴스', '특허·기술', '협력']);
});

test('영문 소식 목록과 회사 홈 목록은 글과 무관하게 납품 그대로다', () => {
    for (const [page, lang] of [
        ['easy', 'en'],
        ['home', 'ko'],
        ['home', 'en'],
        ['cardios', 'ko'],
    ]) {
        assert.equal(
            render(page, lang),
            renderTemplate(pageTemplate(page), raw, page, lang),
            `${page}/${lang}`,
        );
    }
});
