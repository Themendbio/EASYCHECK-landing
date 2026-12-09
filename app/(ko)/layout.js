// 회사 홈·CARDIOS·EASYCHECK 한국어 페이지의 문서 틀 — 페이지별 스타일은 각 페이지가 직접 싣는다.
import { Analytics } from '../../components/analytics';
import { SITE_URL } from '../../lib/site/meta';

export const metadata = { metadataBase: new URL(SITE_URL) };

export default function SiteLayout({ children }) {
    return (
        <html lang="ko">
            <body>
                {children}
                <Analytics />
            </body>
        </html>
    );
}
