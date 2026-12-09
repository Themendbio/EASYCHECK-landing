// 공개 페이지 하나를 그린다 — 승인된 디자인 마크업에 납품 콘텐츠를 채워 빌드할 때 정적 HTML 로 만든다.
import Script from 'next/script';
import { getContent, pageCss, pageTemplate } from '../lib/site/content';
import { PAGE_CLASS, renderTemplate } from '../lib/site/render';

export function SitePage({ page, lang = 'ko' }) {
    const html = renderTemplate(pageTemplate(page), getContent(), page, lang);
    return (
        <>
            <style dangerouslySetInnerHTML={{ __html: pageCss(page) }} />
            <div
                className={`site ${PAGE_CLASS[page]}`}
                dangerouslySetInnerHTML={{ __html: html }}
            />
            <Script src="/site.js" strategy="afterInteractive" />
        </>
    );
}
