// 페이지별 제목·설명·canonical·언어 연결(hreflang)·공유 미리보기 메타를 만든다.
import { getContent } from './content.js';
import { PAGE_PATH, localize } from './render.js';

export const SITE_URL = 'https://themendbio.com';

export function pageMetadata(page, lang = 'ko') {
    const meta = localize(getContent(), lang).pages[page];
    const path = PAGE_PATH[lang][page];
    return {
        title: meta.title,
        description: meta.description || undefined,
        alternates: {
            canonical: path,
            languages: { ko: PAGE_PATH.ko[page], en: PAGE_PATH.en[page] },
        },
        openGraph: {
            type: 'website',
            siteName: 'The M.E.N.D. BioSimulator',
            title: meta.title,
            description: meta.description || undefined,
            url: path,
            locale: lang === 'en' ? 'en_US' : 'ko_KR',
            // 공유 미리보기 그림은 EASYCHECK 용만 있다.
            ...(page === 'easy'
                ? { images: [{ url: '/images/og-image.png', width: 1200, height: 630 }] }
                : {}),
        },
    };
}
