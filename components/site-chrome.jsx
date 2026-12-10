'use client';
// 이벤트 화면의 상단 메뉴와 푸터 — 새 공개 페이지(회사 홈·EASYCHECK)의 것과 같은 모양·문구를 React 로 옮겼다.
import { useEffect, useRef, useState } from 'react';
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
    const headerRef = useRef(null);
    const btnRef = useRef(null);
    const menuRef = useRef(null);
    // 좁은 화면 메뉴가 열린 동안: 첫 링크로 초점을 옮기고, 뒤쪽 본문은 스크롤·탭 이동이 안 되게 막고,
    // Esc 를 누르면 닫고 메뉴 버튼으로 초점을 돌린다. 넓은 화면으로 바뀌면 닫는다 — 납품 페이지(public/site.js)의 메뉴와 같은 동작.
    useEffect(() => {
        if (!open) return undefined;
        const root = document.documentElement;
        const behind = [...(headerRef.current?.parentElement?.children ?? [])].filter(
            (el) => el !== headerRef.current,
        );
        const prevOverflow = root.style.overflow;
        root.style.overflow = 'hidden';
        behind.forEach((el) => el.setAttribute('inert', ''));
        menuRef.current?.querySelector('a')?.focus();
        const onKey = (e) => {
            if (e.key !== 'Escape') return;
            setOpen(false);
            btnRef.current?.focus();
        };
        // 스타일과 같은 조건(max-width: 960px)을 봐야 확대 배율의 소수점 폭(960~961px)에서도 메뉴가 숨는 순간 닫힌다
        const narrow = window.matchMedia('(max-width: 960px)');
        const onResize = () => !narrow.matches && setOpen(false);
        document.addEventListener('keydown', onKey);
        narrow.addEventListener('change', onResize);
        return () => {
            root.style.overflow = prevOverflow;
            behind.forEach((el) => el.removeAttribute('inert'));
            document.removeEventListener('keydown', onKey);
            narrow.removeEventListener('change', onResize);
        };
    }, [open]);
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
        <header ref={headerRef} className={styles.hdr} data-open={open}>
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
                        ref={btnRef}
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
            <div ref={menuRef} id="site-mnav" className={styles.mnav} hidden={!open}>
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
