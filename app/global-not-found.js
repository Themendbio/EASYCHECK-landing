// 없는 주소의 404 화면 — 문서 틀이 여러 개(ko·en·event·policy)라 공통 틀 없이 한국어 문서를 통째로 그린다(next.config.js 의 globalNotFound).
import Link from 'next/link';
import { Analytics } from '../components/analytics';
import { SiteFooter, SiteHeader, SiteShell } from '../components/site-chrome';
import { getChrome } from '../lib/site/chrome';
import { SITE_URL } from '../lib/site/meta';
import styles from './global-not-found.module.css';

export const metadata = {
    metadataBase: new URL(SITE_URL),
    title: '페이지를 찾을 수 없습니다 | 더멘드바이오시뮬레이터',
};

export default function GlobalNotFound() {
    const base = getChrome();
    // 어느 메뉴에도 속하지 않는 화면이라 '지금 보는 메뉴' 표시를 끈다
    const chrome = {
        ...base,
        nav: base.nav.map((item) => ({ ...item, on: false })),
        event: { ...base.event, on: false },
    };
    return (
        <html lang="ko">
            <body className={styles.body}>
                <SiteShell>
                    <SiteHeader chrome={chrome} />
                    <main className={styles.main}>
                        <p className={styles.code}>404</p>
                        <h1 className={styles.title}>페이지를 찾을 수 없습니다</h1>
                        <p className={styles.text}>주소가 바뀌었거나 없는 페이지입니다.</p>
                        <Link className={styles.home} href="/">
                            홈으로 가기
                        </Link>
                    </main>
                    <SiteFooter chrome={chrome} />
                </SiteShell>
                <Analytics />
            </body>
        </html>
    );
}
