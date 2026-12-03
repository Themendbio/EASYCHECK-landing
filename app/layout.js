'use client';
import './globals.css';
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { LanguageProvider } from '../contexts/LanguageContext';
import ko from '../locales/ko.json';
import en from '../locales/en.json';
import { canonicalPath } from '../lib/events';

const translations = {
    ko,
    en,
};

const GA_ID = 'G-GFLHHYT04D';
const SITE_URL = 'https://themendbio.com';
const OG_IMAGE = `${SITE_URL}/images/og-image.png`;
const SITE_TITLE = 'EASYCHECK | 스마트워치로 확인하는 수분 참고지수';
const SITE_DESCRIPTION =
    'EASYCHECK는 스마트워치의 PPG 신호를 AI로 분석해 일상적 수분 관리에 참고할 수 있는 수분 지수를 제공합니다.';

export default function RootLayout({ children }) {
    // 페이지마다 자기 주소를 canonical로 선언한다(전부 홈으로 가리키면 하위 페이지가 색인에서 제외됨).
    // 번호 주소로 옮긴 옛 이벤트 주소는 새 주소를 가리킨다.
    const pathname = usePathname() || '/';
    const canonical = canonicalPath(pathname);
    const pageUrl = canonical === '/' ? `${SITE_URL}/` : `${SITE_URL}${canonical}`;
    // 부스 쿠폰 페이지는 색인하지 않는다 — 경로 레이아웃의 noindex 메타와 어긋나지 않게 전역 값도 맞춘다
    const robots = pathname.startsWith('/event/booth') ? 'noindex, nofollow' : 'index, follow';
    return (
        <html lang="ko">
            <head>
                <title>{SITE_TITLE}</title>
                <meta name="description" content={SITE_DESCRIPTION} />
                <meta
                    name="keywords"
                    content="EASYCHECK, 이지체크, 수분 지수, 수분 관리, 스마트워치, PPG, 폭염, 건강관리"
                />
                <meta name="robots" content={robots} />
                <meta name="theme-color" content="#0068B7" />
                <link rel="canonical" href={pageUrl} />

                {/* Open Graph */}
                <meta property="og:type" content="website" />
                <meta property="og:site_name" content="EASYCHECK" />
                <meta property="og:title" content={SITE_TITLE} />
                <meta property="og:description" content={SITE_DESCRIPTION} />
                <meta property="og:url" content={pageUrl} />
                <meta property="og:image" content={OG_IMAGE} />
                <meta property="og:image:width" content="1200" />
                <meta property="og:image:height" content="630" />
                <meta property="og:image:type" content="image/png" />
                <meta
                    property="og:image:alt"
                    content="EASYCHECK — 스마트워치로 확인하는 수분 참고지수"
                />
                <meta property="og:locale" content="ko_KR" />
                <meta property="og:locale:alternate" content="en_US" />

                {/* Twitter */}
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content={SITE_TITLE} />
                <meta name="twitter:description" content={SITE_DESCRIPTION} />
                <meta name="twitter:image" content={OG_IMAGE} />

                <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
                <link
                    rel="stylesheet"
                    href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable.min.css"
                    crossOrigin="anonymous"
                />
                <link rel="preconnect" href="https://fonts.googleapis.com" />
                <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
                <link
                    rel="stylesheet"
                    href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
                />
            </head>
            <body>
                <Script
                    src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
                    strategy="afterInteractive"
                />
                <Script id="ga-init" strategy="afterInteractive">
                    {`
                        window.dataLayer = window.dataLayer || [];
                        function gtag(){dataLayer.push(arguments);}
                        gtag('js', new Date());
                        gtag('config', '${GA_ID}');
                    `}
                </Script>
                <LanguageProvider translations={translations}>{children}</LanguageProvider>
            </body>
        </html>
    );
}
