// 콘텐츠 값을 HTML 에 넣기 전에 이스케이프하고, 줄바꿈·강조 같은 허용 태그와 안전한 주소만 통과시킨다.
export function esc(s) {
    return String(s ?? '')
        .replace(/&(?!(#\d+|#x[0-9a-f]+|[a-z]+);)/gi, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
/** Text fields may keep line breaks, bold and the design's own <span class="…"> accents; anything else is shown as text. */
export function richText(s) {
    // 살린 여는 태그 수를 태그별로 세어, 짝이 있는 닫는 태그만 살린다(짝 없는 닫는 태그는 글자로 둔다)
    const opened = {};
    return esc(s).replace(
        /&lt;(br)\s*\/?&gt;|&lt;(b|strong|em|small|u|sup|sub)&gt;|&lt;(span)(?: class=&quot;([\w\s-]*)&quot;)?&gt;|&lt;\/(b|strong|em|small|u|sup|sub|span)&gt;/gi,
        (m, br, tag, span, cls, close) => {
            if (br) return '<br>';
            if (tag || span) {
                const name = (tag || span).toLowerCase();
                opened[name] = (opened[name] || 0) + 1;
                if (tag) return `<${tag}>`;
                return cls ? `<span class="${cls}">` : '<span>';
            }
            const name = close.toLowerCase();
            if (!opened[name]) return m;
            opened[name] -= 1;
            return `</${close}>`;
        },
    );
}
/** URLs: site paths, anchors, http(s), mailto and tel only. */
export function safeUrl(u) {
    // 브라우저는 주소 안의 탭·줄바꿈을 지우고 읽으므로('/\t/x' → '//x') 검사 전에 먼저 지운다
    const v = String(u ?? '')
        .replace(/[\t\n\r]/g, '')
        .trim();
    // '//다른도메인'·'/\다른도메인' 은 브라우저가 다른 사이트 주소로 읽으므로 사이트 경로로 보지 않는다
    // 속성값의 문자 참조('&#47;'·'&Tab;' 등)는 브라우저가 해독해 '//다른도메인' 이 될 수 있으므로,
    // 주소의 & 는 항상 &amp; 로 바꿔 검사한 글자 그대로 브라우저에 전달한다
    if (/^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(v)) return esc(v.replace(/&/g, '&amp;'));
    return '#';
}
