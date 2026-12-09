// /event 하위 화면의 문서 틀 — EASYCHECK 서비스 틀 안에 새 공개 페이지와 같은 상단 메뉴·푸터를 두른다.
import { ServiceRoot } from '../../components/service-root';
import { SiteFooter, SiteHeader, SiteShell } from '../../components/site-chrome';
import { getChrome } from '../../lib/site/chrome';

export default function EventLayout({ children }) {
    const chrome = getChrome('event');
    return (
        <ServiceRoot>
            <SiteShell>
                <SiteHeader chrome={chrome} />
                {children}
                <SiteFooter chrome={chrome} />
            </SiteShell>
        </ServiceRoot>
    );
}
