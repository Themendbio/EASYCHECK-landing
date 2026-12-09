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
    return esc(s)
        .replace(/&lt;br\s*\/?&gt;/gi, '<br>')
        .replace(/&lt;(\/?)(b|strong|em|small|u|sup|sub)&gt;/gi, '<$1$2>')
        .replace(/&lt;span(?: class=&quot;([\w\s-]*)&quot;)?&gt;/gi, (_m, c) =>
            c ? `<span class="${c}">` : '<span>',
        )
        .replace(/&lt;\/span&gt;/gi, '</span>');
}
/** URLs: site paths, anchors, http(s), mailto and tel only. */
export function safeUrl(u) {
    const v = String(u ?? '').trim();
    // '//다른도메인'·'/\다른도메인' 은 브라우저가 다른 사이트 주소로 읽으므로 사이트 경로로 보지 않는다
    if (/^(https?:\/\/|mailto:|tel:|\/(?![/\\])|#)/i.test(v)) return esc(v);
    return '#';
}
