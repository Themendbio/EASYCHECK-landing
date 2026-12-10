// 글 본문 마크다운을 HTML 로 바꾼다 — 바깥(http·https) 링크만 새 탭으로 열게 한다.
import { Marked } from 'marked';

const escapeAttr = (text) =>
    text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const marked = new Marked({
    renderer: {
        link({ href, title, tokens }) {
            if (!/^https?:\/\//i.test(href)) return false; // 안쪽 링크는 기본 렌더러로
            const titleAttr = title ? ` title="${escapeAttr(title)}"` : '';
            return `<a href="${escapeAttr(href)}"${titleAttr} target="_blank" rel="noopener noreferrer">${this.parser.parseInline(tokens)}</a>`;
        },
    },
});

export function renderMarkdown(markdown) {
    return marked.parse(markdown, { async: false });
}
