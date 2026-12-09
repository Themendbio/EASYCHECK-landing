// 페이지별 제목·설명·canonical·언어 연결(hreflang)·공유 미리보기 메타를 만든다.
import { getContent } from './content.js';
import { PAGE_PATH, localize } from './render.js';

export const SITE_URL = 'https://themendbio.com';

// 페이지별 공유 미리보기 그림(1200×630) — 한국어·영문이 같은 그림을 쓴다. 없는 페이지는 그림 없이 나간다.
export const OG_IMAGES = {
    easy: '/images/og-image.png',
};

export function pageMetadata(page, lang = 'ko') {
    const meta = localize(getContent(), lang).pages[page];
    const path = PAGE_PATH[lang][page];
    const image = OG_IMAGES[page];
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
            ...(image ? { images: [{ url: image, width: 1200, height: 630 }] } : {}),
        },
        ...(image ? { twitter: { card: 'summary_large_image' } } : {}),
    };
}
