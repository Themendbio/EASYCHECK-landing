// /policy 하위 법적 고지 페이지(개인정보처리방침·계정 삭제)의 공통 틀 — 새 공개 페이지와 같은 상단 메뉴·푸터를 두른다.
import { ServiceRoot } from '../../components/service-root';
import { SiteFooter, SiteHeader, SiteShell } from '../../components/site-chrome';
import { getChrome } from '../../lib/site/chrome';

export default function PolicyLayout({ children }) {
    const chrome = getChrome();
    return (
        <ServiceRoot>
            <SiteShell>
                <SiteHeader chrome={chrome} />
                <main className="min-h-[60vh] tracking-[-0.025em] text-ec-ink">{children}</main>
                <SiteFooter chrome={chrome} />
            </SiteShell>
        </ServiceRoot>
    );
}
