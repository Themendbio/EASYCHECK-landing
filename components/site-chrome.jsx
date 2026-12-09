'use client';
// 이벤트 화면의 상단 메뉴와 푸터 — 새 공개 페이지(회사 홈·EASYCHECK)의 것과 같은 모양·문구를 React 로 옮겼다.
import { useState } from 'react';
import Link from 'next/link';
import styles from './site-chrome.module.css';

const ARROW = (
    <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        aria-hidden="true"
    >
        <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
);

function ContactPill({ contact, tone }) {
    return (
        <a className={styles.pill} data-tone={tone} href={contact.href}>
            <span>{contact.label}</span>
            <i className={styles.pillIcon} aria-hidden="true">
                {ARROW}
            </i>
        </a>
    );
}

export function SiteShell({ children }) {
    return <div className={styles.shell}>{children}</div>;
}

export function SiteHeader({ chrome }) {
    const [open, setOpen] = useState(false);
    const links = (onNavigate) =>
        chrome.nav.map((item) => (
            <Link
                key={item.href}
                href={item.href}
                className={item.on ? styles.on : undefined}
                aria-current={item.on ? 'true' : undefined}
                onClick={onNavigate}
            >
                {item.label}
            </Link>
        ));
    return (
        <header className={styles.hdr} data-open={open}>
            <div className={styles.hdrIn}>
                <Link href="/" aria-label="더멘드바이오시뮬레이터 홈">
                    <img
                        className={styles.logo}
                        src={chrome.logo}
                        alt="The M.E.N.D. BioSimulator"
                    />
                </Link>
                <nav className={styles.nav} aria-label="주요 메뉴">
                    {links()}
                </nav>
                <div className={styles.hdrRight}>
                    <ContactPill contact={chrome.contact} />
                    <button
                        type="button"
                        className={styles.menuBtn}
                        aria-label="메뉴"
                        aria-controls="site-mnav"
                        aria-expanded={open}
                        onClick={() => setOpen((value) => !value)}
                    >
                        <i />
                        <i />
                        <i />
                    </button>
                </div>
            </div>
            {/* 좁은 화면 메뉴 — 상단 메뉴와 같은 링크를 오른쪽 위 버튼으로 연다 */}
            <div id="site-mnav" className={styles.mnav} hidden={!open}>
                <nav aria-label="주요 메뉴">{links(() => setOpen(false))}</nav>
                <div className={styles.mnavFoot}>
                    <ContactPill contact={chrome.contact} tone="ink" />
                </div>
            </div>
        </header>
    );
}

export function SiteFooter({ chrome }) {
    const { company } = chrome;
    return (
        <footer className={styles.ft}>
            <div className={styles.wrap}>
                <div className={styles.ftIn}>
                    <div>
                        <div className={styles.co}>{company.name}</div>
                        <p>
                            대표 {company.ceo}
                            <br />
                            사업자등록번호 {company.bizno}
                            <br />
                            통신판매업 신고번호 {company.ecomno}
                        </p>
                    </div>
                    <div>
                        <div className={styles.co}>{company.contactTitle}</div>
                        <p>
                            주소 {company.addr}
                            <br />
                            이메일 {company.email}
                        </p>
                    </div>
                    <nav aria-label="푸터 메뉴">
                        {chrome.nav.map((item) => (
                            <Link key={item.href} href={item.href}>
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                </div>
                <div className={styles.ftLogo} aria-hidden="true">
                    <img src={chrome.logoWhite} alt="" />
                </div>
                <div className={styles.ftDis}>
                    <div className={styles.ftDisText}>{chrome.disclaimer}</div>
                    <div className={styles.ftLinks}>
                        {chrome.policy.map((item) => (
                            <Link key={item.href} href={item.href}>
                                {item.label}
                            </Link>
                        ))}
                    </div>
                </div>
                <div className={styles.copy}>{chrome.copyright}</div>
            </div>
        </footer>
    );
}
