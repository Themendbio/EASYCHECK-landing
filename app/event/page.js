'use client';
// 이벤트 목록 — 진행 중과 종료를 한 화면의 두 구역으로 보여 주고 번호 주소의 상세로 연결한다.
import { useEffect } from 'react';
import Link from 'next/link';
import { useEventBoard } from '../../hooks/useEventClosed';
import { eventPath, formatPeriod, winnersPath } from '../../lib/events';
import { IconChevronRight, IconClock } from '../../components/icons';

// 카드 한 장 — 사진·제목·기간만 담는다. 진행 중은 남은 날을 붙이고, 종료는 사진을 흑백으로 눌러 준다.
function EventCard({ event, ended }) {
    return (
        <li className="overflow-hidden rounded-[20px] border border-ec-line bg-white">
            <Link
                href={eventPath(event.no)}
                className="focus-ring group flex items-center gap-4 p-4 lg:gap-6 lg:p-5"
            >
                <div className="flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-2xl border border-ec-line bg-white p-2 lg:h-[112px] lg:w-[112px]">
                    <img
                        src={event.image}
                        alt={event.imageAlt}
                        loading="lazy"
                        className={`h-full w-full object-contain ${ended ? 'opacity-60 grayscale' : ''}`}
                    />
                </div>
                <div className="min-w-0 flex-1">
                    {/* 종료 여부는 구역 제목과 흑백 사진이 말해 주므로 카드에는 남은 날만 붙인다 */}
                    {!ended && (
                        <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-ec-acc px-2.5 py-1 text-[12px] font-semibold text-white">
                            <IconClock size={13} strokeWidth={2.4} />
                            {event.daysLeft === 0 ? '오늘 종료' : `D-${event.daysLeft}`}
                        </span>
                    )}
                    <h3
                        className={`text-[17px] leading-[1.35] font-bold tracking-[-0.03em] lg:text-[20px] ${
                            ended ? 'text-ec-muted' : 'text-ec-ink'
                        }`}
                        style={{ wordBreak: 'keep-all' }}
                    >
                        {event.title}
                    </h3>
                    <p className="mt-1 text-[13px] font-medium text-ec-muted tabular-nums lg:text-[14px]">
                        {formatPeriod(event)}
                    </p>
                </div>
                {/* 폰 너비에서는 제목 한 줄을 지키려고 화살표를 숨긴다 */}
                <IconChevronRight
                    size={20}
                    className="hidden shrink-0 text-ec-muted transition-transform duration-200 group-hover:translate-x-0.5 lg:block"
                />
            </Link>
            {ended && event.hasWinners && (
                <Link
                    href={winnersPath(event.no)}
                    className="focus-ring flex min-h-[48px] items-center justify-center border-t border-ec-line text-[14px] font-semibold text-ec-blue transition-colors duration-150 hover:bg-ec-soft"
                >
                    당첨자 발표
                </Link>
            )}
        </li>
    );
}

// 구역 제목 — 이름 옆에 개수를 붙여 비었는지 바로 보이게 한다
function SectionHeading({ id, label, count, aria }) {
    return (
        <h2
            id={id}
            aria-label={aria}
            className="flex items-baseline gap-2 text-[20px] font-bold tracking-[-0.035em] text-ec-ink lg:text-[24px]"
        >
            {label}
            <span className="text-[16px] font-semibold text-ec-muted tabular-nums lg:text-[18px]">
                {count}
            </span>
        </h2>
    );
}

export default function EventListPage() {
    const { ongoing, ended } = useEventBoard();
    useEffect(() => {
        // 홈에서 넘어왔다가 뒤로 가면 홈은 제목을 다시 쓰지 않으므로 떠날 때 되돌린다
        const previous = document.title;
        document.title = 'EASYCHECK 이벤트';
        return () => {
            document.title = previous;
        };
    }, []);

    return (
        <main className="bg-white tracking-[-0.025em] text-ec-ink">
            {/* 목록 머리 — 사이트 상단 메뉴·푸터는 /event 레이아웃이 두르고, 여기는 새 공개 페이지와 같은 옅은 바탕 위에 제목만 둔다 */}
            <section className="bg-ec-sky">
                <div className="mx-auto max-w-[960px] container-x py-12 lg:py-[72px]">
                    <p className="flex items-center gap-3 text-[14px] font-semibold text-ec-blue lg:text-[15px]">
                        <i aria-hidden className="block h-[1.5px] w-11 bg-current" />
                        EASYCHECK
                    </p>
                    <h1
                        className="anim-up mt-4 text-[34px] leading-[1.24] font-bold tracking-[-0.04em] text-ec-ink lg:text-[46px]"
                        style={{ wordBreak: 'keep-all' }}
                    >
                        이벤트
                    </h1>
                </div>
            </section>

            <div className="mx-auto max-w-[960px] container-x py-10 lg:py-14">
                <section aria-labelledby="ongoing-heading">
                    <SectionHeading
                        id="ongoing-heading"
                        label="진행 중"
                        count={ongoing.length}
                        aria={`진행 중 이벤트 ${ongoing.length}개`}
                    />
                    {ongoing.length > 0 ? (
                        <ul className="mt-4 space-y-4">
                            {ongoing.map((e) => (
                                <EventCard key={e.no} event={e} ended={false} />
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-4 rounded-[20px] bg-ec-soft px-5 py-7 text-center text-[14px] text-ec-muted lg:text-[15px]">
                            진행 중인 이벤트가 없습니다.
                        </p>
                    )}
                </section>

                {ended.length > 0 && (
                    <section aria-labelledby="ended-heading" className="mt-10 lg:mt-14">
                        <SectionHeading
                            id="ended-heading"
                            label="종료"
                            count={ended.length}
                            aria={`종료된 이벤트 ${ended.length}개`}
                        />
                        <ul className="mt-4 space-y-4">
                            {ended.map((e) => (
                                <EventCard key={e.no} event={e} ended />
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </main>
    );
}
