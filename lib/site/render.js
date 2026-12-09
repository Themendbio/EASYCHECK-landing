// 회사 홈·CARDIOS·EASYCHECK 페이지 마크업의 {{…}} 자리에 문구·이미지·목록을 채운다(서버 의존 없는 순수 함수, 납품 코드에서 관리자 편집 기능만 뺐다).
import { esc, richText, safeUrl } from './html.js';
import { LIST_RENDER } from './lists.js';
export const PAGE_CLASS = { home: 'p-home', cardios: 'p-cardios', easy: 'p-easy' };
export const PAGE_PATH = {
    ko: { home: '/', cardios: '/cardios', easy: '/easycheck' },
    en: { home: '/en', cardios: '/en/cardios', easy: '/en/easycheck' },
};
/**
 * The content as one language sees it. Korean is the base; English replaces text, links,
 * lists, company details and page titles, and keeps the Korean pictures and videos.
 */
export function localize(c, lang) {
    if (lang === 'ko') return c;
    const fields = {};
    for (const [k, f] of Object.entries(c.fields))
        fields[k] =
            f.type === 'text' || f.type === 'link' ? { ...f, value: c.en.fields[k] ?? f.value } : f;
    const pages = { ...c.pages };
    for (const p of Object.keys(pages))
        pages[p] = { ...pages[p], ...c.en.pages[p], path: PAGE_PATH.en[p] };
    return { ...c, fields, pages, global: c.en.global, lists: c.en.lists };
}
/** Language switch in the header, links between pages, and the fixed words of the markup. */
function forLanguage(tpl, page, lang, markup) {
    let t = tpl;
    if (lang === 'en') {
        t = t
            .replace(
                /href="\/(?!assets\/|uploads\/|en\b)([^"]*)"/g,
                (_m, rest) => `href="/en${rest ? '/' + rest : ''}"`,
            )
            .replace(/href="\/en\/#/g, 'href="/en#');
        for (const [ko, en] of Object.entries(markup)) {
            if (ko.includes('{{g:')) t = t.split(ko).join(en.replace(/[<>"]/g, ''));
            else
                t = t
                    .split(`"${ko}"`)
                    .join(`"${esc(en)}"`)
                    .split(`>${ko}<`)
                    .join(`>${esc(en)}<`);
        }
    }
    return t.replace(
        /<div class="lang"><a class="on" href="#top">([\s\S]*?)<\/a><span aria-hidden="true">·<\/span><a href="#top">([\s\S]*?)<\/a><\/div>/g,
        (_m, ko, en) =>
            `<div class="lang"><a${lang === 'ko' ? ' class="on" aria-current="true"' : ''} href="${PAGE_PATH.ko[page]}" hreflang="ko" lang="ko">${ko}</a>` +
            `<span aria-hidden="true">·</span><a${lang === 'en' ? ' class="on" aria-current="true"' : ''} href="${PAGE_PATH.en[page]}" hreflang="en" lang="en">${en}</a></div>`,
    );
}
/** 한국어 상단 메뉴 끝에 붙이는 이벤트 링크 — 이벤트 화면은 한국어뿐이라 영문 페이지에는 두지 않는다. */
export const EVENT_NAV = { href: '/event', label: '이벤트' };
function withEventLink(tpl, lang) {
    if (lang !== 'ko') return tpl;
    return tpl.replace(
        /(<nav aria-label="주요 메뉴" class="nav">[\s\S]*?)(<\/nav>)/,
        `$1<a href="${EVENT_NAV.href}">${EVENT_NAV.label}</a>$2`,
    );
}
export function renderTemplate(tpl, content, page = 'home', lang = 'ko') {
    const c = localize(content, lang);
    const t = withEventLink(forLanguage(tpl, page, lang, content.en?.markup || {}), lang);
    return t.replace(/\{\{(t|a|i|v|h|g|list):([\w.-]+)\}\}/g, (_m, kind, key) => {
        if (kind === 'list') {
            const fn = LIST_RENDER[key];
            return fn ? fn(c.lists, lang) : '';
        }
        if (kind === 'g') return esc(c.global[key]?.value ?? '');
        const v = c.fields[key]?.value ?? '';
        if (kind === 't') return richText(v);
        if (kind === 'a') return esc(v.replace(/<[^>]*>/g, ''));
        return safeUrl(v);
    });
}
