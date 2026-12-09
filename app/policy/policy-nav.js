'use client';
// 두 정책 페이지(개인정보처리방침·계정 삭제)를 오가는 본문 상단 알약 모양 버튼 묶음
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
    { href: '/policy/privacy', label: '개인정보처리방침' },
    { href: '/policy/account-deletion', label: '계정·데이터 삭제' },
];

export default function PolicyNav() {
    const pathname = usePathname() || '';

    return (
        <nav aria-label="약관 탐색" className="mb-8">
            <div className="inline-flex gap-1 rounded-full border border-ec-line p-1">
                {TABS.map((tab) => {
                    const active = pathname.startsWith(tab.href);
                    return (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            aria-current={active ? 'page' : undefined}
                            className={[
                                'inline-flex items-center min-h-11 px-4 rounded-full text-[14px] font-semibold transition-colors focus-ring',
                                active
                                    ? 'bg-ec-ink text-white'
                                    : 'text-ec-muted hover:bg-ec-soft',
                            ].join(' ')}
                        >
                            {tab.label}
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
