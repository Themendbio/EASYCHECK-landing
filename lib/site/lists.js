// 소식·연구·성과·파트너·후기 목록의 마크업을 만든다(승인된 디자인 마크업과 글자 단위로 같아야 한다).
import { esc, safeUrl } from './html.js';
const UI = {
    ko: {
        pick: '후기 선택',
        all: '전체',
        cats: '분류',
        pages: '페이지',
        prev: '이전 페이지',
        next: '다음 페이지',
        more: '뉴스 더보기',
        wins: '주요 성과',
        slot: '이미지 첨부 자리',
    },
    en: {
        pick: 'Choose a review',
        all: 'All',
        cats: 'Categories',
        pages: 'Pages',
        prev: 'Previous page',
        next: 'Next page',
        more: 'More news',
        wins: 'Milestones',
        slot: 'Image placeholder',
    },
};
// 납품 콘텐츠에 날짜가 아직 안 정해진 소식은 'YYYY.MM' 으로 들어 있다 — 그 글자를 그대로 내보내지 않고 날짜 칸을 비운다.
const DATE_PLACEHOLDER = 'YYYY.MM';
const shownDate = (date) => (date === DATE_PLACEHOLDER ? '' : date);
const ARROW =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const pgArrow = (d) =>
    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="${d}"/></svg>`;
function filterBar(tags, lang) {
    const t = UI[lang];
    const cats = [t.all, ...Array.from(new Set(tags))];
    return (
        `<div class="nwf" role="group" aria-label="${t.cats}">` +
        cats
            .map((c, i) => {
                const all = i === 0;
                return `<button type="button" data-c="${all ? 'all' : esc(c)}" class="${all ? 'on' : ''}" aria-pressed="${all ? 'true' : 'false'}">${esc(c)}</button>`;
            })
            .join('') +
        '</div>'
    );
}
function listWithPreview(items, o) {
    const per = o.per || 0;
    let rows = '';
    let imgs = '';
    items.forEach((it, i) => {
        const on = i === 0 ? ' on' : '';
        const hid = per && i >= per ? ' hidden' : '';
        const d = it.desc ? `<span class="nw-d">${esc(it.desc)}</span>` : '';
        rows +=
            `<li class="nw${on}${it.static ? ' nw-static' : ''}" data-i="${i}" data-c="${esc(it.tag)}"${hid}><a${it.static ? '' : ` href="${safeUrl(it.link || o.moreHref || '#')}"`}>` +
            `<span class="nw-y">${esc(shownDate(it.date))}</span><span class="nw-t">${esc(it.tag)}</span><span class="nw-c"><span class="nw-h">${esc(it.title)}</span>${d}</span>` +
            `<span class="nw-ar" aria-hidden="true">${ARROW}</span></a></li>`;
        const cls = [on.trim(), it.fit ? 'fit' : ''].filter(Boolean).join(' ');
        imgs += `<img class="${cls}" data-i="${i}" src="${safeUrl(it.image)}" alt="">`;
    });
    let pg = '';
    if (per && items.length > per) {
        const n = Math.ceil(items.length / per);
        let nums = '';
        for (let k = 0; k < n; k++)
            nums += `<button type="button" class="pg-n${k === 0 ? ' on' : ''}" data-p="${k}"${k === 0 ? ' aria-current="page"' : ''}>${k + 1}</button>`;
        pg =
            `<div class="pgr" role="group" aria-label="${UI[o.lang].pages}"><button type="button" class="pg-pv" aria-label="${UI[o.lang].prev}" disabled>${pgArrow('M15 6l-6 6 6 6')}</button><span class="pg-ns">` +
            nums +
            `</span><button type="button" class="pg-nx" aria-label="${UI[o.lang].next}">${pgArrow('M9 6l6 6-6 6')}</button></div>`;
    }
    const m = o.more
        ? `<a class="nws-more" href="${safeUrl(o.moreHref || '#')}"><span>${esc(o.more)}</span><i aria-hidden="true">+</i></a>`
        : '';
    const foot = pg || m ? `<div class="nws-f">${pg}${m}</div>` : '';
    const perAt = per ? ` data-per="${per}"` : '';
    const box =
        `<div class="nwx rv${o.extraCls || ''}"${perAt}><div class="nwx-l"><ul class="nws">${rows}</ul>${o.footOut ? '' : foot}</div>` +
        `<div class="nwx-p" aria-hidden="true">${imgs}</div></div>`;
    return o.footOut ? box + foot : box;
}
function newsHome(l, lang) {
    return listWithPreview(l.news_home.items, { lang, more: UI[lang].more, moreHref: '#news' });
}
function newsEasy(l, lang) {
    const items = l.news_easy.items;
    return (
        filterBar(
            items.map((i) => i.tag),
            lang,
        ) + listWithPreview(items, { lang, more: UI[lang].more, moreHref: '#news', per: 3 })
    );
}
function research(l, lang) {
    const items = l.research.items;
    return (
        '<div class="rcw">' +
        filterBar(
            items.map((i) => i.tag),
            lang,
        ) +
        listWithPreview(items, {
            lang,
            moreHref: '#research',
            extraCls: ' rc',
            per: 3,
            footOut: true,
        }) +
        '</div>'
    );
}
function wins(l, lang) {
    const cards = l.wins.items
        .map(
            (w) =>
                `<article class="win"><div class="win-img">${w.image ? `<img src="${safeUrl(w.image)}" alt="">` : '<span class="win-ph">' + UI[lang].slot + '</span>'}</div><div class="win-b"><span class="win-t">${esc(w.tag)}</span><h3>${esc(w.title)}</h3><p>${esc(w.desc)}</p></div></article>`,
        )
        .join('');
    return `<div class="wins" aria-label="${UI[lang].wins}"><div class="wins-tr">${cards}<div class="wins-dup" aria-hidden="true">${cards}</div></div></div>`;
}
function partners(l) {
    return l.partners.groups
        .map((g) => {
            const cs = l.partners.items
                .filter((p) => p.group === g.name)
                .map(
                    (p) => `<li class="pp-c"><b>${esc(p.name)}</b><span>${esc(p.role)}</span></li>`,
                )
                .join('');
            return `<div class="pp-r rv"><div class="pp-k"><b>${esc(g.name)}</b><span>${esc(g.desc)}</span></div><ul class="pp-l" role="list">${cs}</ul></div>`;
        })
        .join('');
}
function trust(l) {
    const one = l.trust.items.map((t) => `<span>${esc(t.text)}</span>`).join('');
    return one + one;
}
function reviews(l, lang) {
    const items = l.reviews.items;
    const on = (i) => (i === 0 ? 'on' : '');
    const ph = items
        .map((r, i) => `<img class="${on(i)}" data-i="${i}" src="${safeUrl(r.image)}" alt="">`)
        .join('');
    const qs = items
        .map((r, i) => `<blockquote class="${on(i)}" data-i="${i}">${esc(r.desc)}</blockquote>`)
        .join('');
    const ns = items
        .map(
            (r, i) =>
                `<p class="${on(i)}" data-i="${i}"><b>${esc(r.title)}</b><span>${esc(r.role)}</span></p>`,
        )
        .join('');
    const dots = items
        .map(
            (r, i) =>
                `<button type="button" class="rw-d${i === 0 ? ' on' : ''}" data-i="${i}" aria-label="${esc(r.title)}" aria-pressed="${i === 0 ? 'true' : 'false'}">` +
                `<img src="${safeUrl(r.image)}" alt=""><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="30"/></svg></button>`,
        )
        .join('');
    return (
        `<div class="rw" data-n="${items.length}"><div class="rw-card">` +
        `<div class="rw-ph" aria-hidden="true">${ph}</div>` +
        `<div class="rw-b"><span class="rw-qm" aria-hidden="true">“</span><div class="rw-q" aria-live="polite">${qs}</div><div class="rw-n">${ns}</div></div>` +
        `</div><div class="rw-dots" role="group" aria-label="${UI[lang].pick}">${dots}</div></div>`
    );
}
export const LIST_RENDER = {
    news_home: newsHome,
    news_easy: newsEasy,
    research,
    wins,
    partners,
    trust,
    reviews,
};
