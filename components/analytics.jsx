// 방문 분석(GA4) 태그 — 문서 틀이 여러 개라 한 곳에 두고 함께 쓴다.
import Script from 'next/script';

const GA_ID = 'G-GFLHHYT04D';

export function Analytics() {
    return (
        <>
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
        </>
    );
}
