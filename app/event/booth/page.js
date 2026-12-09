'use client';
// 전시 부스 QR로 열리는 쿠폰 등록 화면 — 카카오 로그인 뒤 서버 결과에 따라 화면 하나를 보여 준다.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { EVENT } from '../../../lib/event-config';
import {
    boothView,
    formatKstDate,
    formatKstDotDate,
    formatKstFullDate,
    isBoothResponse,
    parseBoothReturn,
} from '../../../lib/booth-coupon';
import { useKakaoSdk } from '../../../hooks/useKakaoSdk';
import { Footer } from '../../../components/footer';
import { IconPlay } from '../../../components/icons';
import styles from '../prereg/event.module.css';
import booth from './booth.module.css';

const { REDIRECT_PATH, STORE_URL, CLAIM_END, JOIN_BY, BONUS_DAYS } = EVENT.BOOTH;
// 닉네임이 매우 길어도 문장이 무너지지 않게 자른다
const NICKNAME_MAX = 20;

async function submitBooth(code, boothCode) {
    const res = await fetch(`${EVENT.API_BASE}/events/booth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            redirect_uri: `${window.location.origin}${REDIRECT_PATH}`,
            booth_code: boothCode,
        }),
    });
    if (!res.ok) throw new Error(`booth failed: ${res.status}`);
    const body = await res.json();
    if (!isBoothResponse(body)) throw new Error('booth response invalid');
    return body;
}

// 개발 모드 전용 미리보기 값 — 운영 빌드에서는 호출하는 분기와 함께 제거된다
function previewResponse(status) {
    return {
        status,
        nickname: '홍길동',
        bonus_days: 30,
        free_until: '2027-01-17T23:59:59+09:00',
        join_by: '2027-01-31T23:59:59+09:00',
    };
}

const PREVIEW_STATUSES = [
    'registered',
    'activated',
    'subscribed',
    'expired',
    'closed',
    'invalid_code',
];

function nicknameLead(nickname) {
    if (!nickname) return '';
    const name =
        [...nickname].length > NICKNAME_MAX
            ? `${[...nickname].slice(0, NICKNAME_MAX).join('')}…`
            : nickname;
    return `${name}님, `;
}

// 카카오 말풍선 — 버튼 안 장식(사전예약 페이지와 같은 모양)
function KakaoMark() {
    return (
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
                fill="currentColor"
                d="M12 3C6.9 3 2.8 6.3 2.8 10.3c0 2.6 1.7 4.9 4.3 6.2-.2.7-.7 2.5-.8 2.9-.1.5.2.5.4.4.2-.1 2.6-1.8 3.7-2.5.5.1 1.1.1 1.6.1 5.1 0 9.2-3.3 9.2-7.1S17.1 3 12 3Z"
            />
        </svg>
    );
}

function CheckMark({ size = 18 }) {
    return (
        <svg viewBox="0 0 24 24" width={size} height={size} fill="none" aria-hidden="true">
            <path
                d="m5 12.5 4.5 4.5L19 7.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

// 쿠폰 그림 — 왼쪽은 혜택, 절취선 오른쪽은 지금 상태(기한·적용·불가)
function Ticket({ days, tone, stubLabel, stubValue, label }) {
    return (
        <div className={booth.ticket} data-tone={tone} role="img" aria-label={label}>
            <div className={booth.ticketMain}>
                <span className={booth.ticketBrand}>EASYCHECK 프리미엄 이용권</span>
                <span className={booth.ticketValue}>
                    {days}
                    <small>일</small>
                </span>
            </div>
            <div className={booth.ticketStub}>
                {tone === 'done' && (
                    <span className={booth.ticketCheck}>
                        <CheckMark size={14} />
                    </span>
                )}
                {stubLabel && <span className={booth.stubLabel}>{stubLabel}</span>}
                <span className={booth.stubValue} data-kind={stubLabel ? 'date' : 'word'}>
                    {stubValue}
                </span>
            </div>
        </div>
    );
}

// 혜택 이름 — 30일이면 '한 달 이용권', 일수가 바뀌면 숫자로 말한다
function passName(days) {
    return days === 30 ? '한 달 이용권' : `${days}일 이용권`;
}

// 상태별 문구와 구성 — title 은 줄 단위, steps 는 끝낸 단계 수(null 이면 안내 구역 없음)
function copyFor(view, response) {
    const lead = nicknameLead(response?.nickname);
    const days = response?.bonus_days ?? BONUS_DAYS;
    const ticket = (tone, stubLabel, stubValue, label) => ({
        days,
        tone,
        stubLabel,
        stubValue,
        label,
    });
    switch (view) {
        case 'idle':
            return {
                title: ['프리미엄', passName(days)],
                desc: (
                    <>
                        카카오 계정으로 쿠폰을 받으면 EASYCHECK 프리미엄을 {days}일 동안 무료로
                        이용할 수 있습니다.
                    </>
                ),
                ticket: ticket(
                    'on',
                    '가입 기한',
                    formatKstDotDate(JOIN_BY),
                    `프리미엄 ${days}일 이용권, 가입 기한 ${formatKstFullDate(JOIN_BY)}`,
                ),
                steps: 0,
            };
        case 'registered':
            return {
                mark: 'check',
                title: ['쿠폰 등록 완료'],
                desc: (
                    <>
                        {lead}
                        <strong>{formatKstDate(response?.join_by)}</strong>까지 같은 카카오 계정으로
                        앱에 가입하시면 프리미엄 {passName(days)}이 적용됩니다.
                    </>
                ),
                ticket: ticket(
                    'on',
                    '가입 기한',
                    formatKstDotDate(response?.join_by),
                    `등록된 쿠폰, 가입 기한 ${formatKstDate(response?.join_by)}`,
                ),
                steps: 1,
            };
        case 'activated':
            return {
                mark: 'check',
                title: ['쿠폰 적용 완료'],
                desc: (
                    <>
                        {lead}프리미엄 {passName(days)}이 적용되어{' '}
                        <strong>{formatKstDate(response?.free_until)}</strong>까지 무료로 이용하실
                        수 있습니다.
                    </>
                ),
                ticket: ticket(
                    'done',
                    '이용 기한',
                    formatKstDotDate(response?.free_until),
                    `적용된 쿠폰, ${formatKstDate(response?.free_until)}까지 무료 이용`,
                ),
                steps: 3,
            };
        case 'subscribed':
            return {
                mark: 'info',
                title: ['적용 대상이 아닙니다'],
                desc: '이 쿠폰은 구독 이력이 없는 계정에만 적용됩니다.',
                ticket: ticket('off', null, '대상 아님', '적용 대상이 아닌 쿠폰'),
                steps: null,
            };
        case 'expired':
            return {
                mark: 'info',
                title: ['쿠폰 유효기간 만료'],
                desc: `${formatKstDate(response?.join_by)}까지 앱에 가입해야 사용할 수 있는 쿠폰입니다.`,
                ticket: ticket('off', null, '기한 만료', '유효기간이 지난 쿠폰'),
                steps: null,
            };
        case 'used':
            return {
                mark: 'info',
                title: ['사용 완료된 쿠폰'],
                desc: '쿠폰은 카카오 계정당 1회만 사용할 수 있습니다.',
                ticket: ticket('off', null, '사용 완료', '이미 사용한 쿠폰'),
                steps: null,
            };
        case 'closed':
            return {
                mark: 'info',
                title: ['쿠폰 발급 종료'],
                desc: '전시 기간에만 받을 수 있는 쿠폰입니다. 발급 기간이 종료되었습니다.',
                ticket: ticket('off', null, '발급 종료', '발급이 끝난 쿠폰'),
                steps: null,
            };
        case 'invalid_code':
            return {
                mark: 'info',
                title: ['잘못된 접근입니다'],
                desc: '전시 부스의 QR 코드로 다시 접속해 주세요.',
                steps: null,
            };
        case 'error':
            return {
                mark: 'info',
                title: ['일시적인 오류입니다'],
                desc: '잠시 후 다시 시도해 주세요.',
                steps: null,
            };
        default:
            return { title: ['확인 중입니다…'], steps: null };
    }
}

const STEPS = [
    { place: '이 페이지에서', name: '카카오로 쿠폰 받기' },
    { place: 'EASYCHECK 앱에서', name: '같은 카카오 계정으로 가입' },
    { place: '자동 적용', name: `프리미엄 ${BONUS_DAYS}일 무료 이용` },
];

// 주소를 읽어 첫 상태를 정한다 — 카카오에서 돌아온 경우 일회용 code·state 는 주소에서 지운다
function readLocation() {
    const params = new URLSearchParams(window.location.search);
    const base = {
        boothCode: null,
        response: null,
        failed: false,
        pendingCode: null,
    };

    // 개발 모드 전용 — ?preview=<상태> 로 서버 호출 없이 화면을 그려 본다
    if (process.env.NODE_ENV !== 'production') {
        const preview = params.get('preview');
        const boothCode = params.get('c') || 'PREVIEW';
        if (preview === 'error') return { ...base, boothCode, failed: true };
        if (preview === 'used') {
            return {
                ...base,
                boothCode,
                response: { ...previewResponse('expired'), join_by: null },
            };
        }
        if (PREVIEW_STATUSES.includes(preview)) {
            return { ...base, boothCode, response: previewResponse(preview) };
        }
    }

    const { boothCode, pendingCode, returned } = parseBoothReturn(window.location.search);
    if (returned) {
        // 카카오에서 돌아옴 — 일회용 code·state 를 주소에서 지워 새로고침 재제출을 막는다(부스 코드만 남김)
        window.history.replaceState(
            null,
            '',
            boothCode ? `${REDIRECT_PATH}?c=${encodeURIComponent(boothCode)}` : REDIRECT_PATH,
        );
    }
    // state 가 없으면 부스 코드가 없어 안내 화면 — 코드가 맞는지는 서버가 판정한다
    // 동의 화면에서 취소하면 code 없이 error=access_denied 로 돌아온다 — pendingCode 가 없어 처음 화면
    return { ...base, boothCode, pendingCode };
}

export default function BoothCouponPage() {
    const { ready, error: sdkError } = useKakaoSdk();
    // 주소를 읽기 전(정적 프리렌더 포함)에는 null — 확인 중 화면을 보여 안내 화면이 잠깐 비치지 않게 한다
    const [init, setInit] = useState(null);
    // 서버 응답과 요청 실패 — 요청 중인지는 이 둘이 비었는지로 안다
    const [fetched, setFetched] = useState(null);
    const [requestFailed, setRequestFailed] = useState(false);

    // 개발 모드 strict mode 는 마운트 effect 를 두 번 돌린다 — 주소 읽기·정리는 한 번만
    const readOnce = useRef(false);

    useEffect(() => {
        if (readOnce.current) return;
        readOnce.current = true;
        // 정적 export 라 주소는 마운트 뒤에만 읽을 수 있다
        setInit(readLocation());
    }, []);

    useEffect(() => {
        if (!init?.pendingCode) return;
        let cancelled = false;
        submitBooth(init.pendingCode, init.boothCode)
            .then((r) => {
                if (!cancelled) setFetched(r);
            })
            .catch(() => {
                if (!cancelled) setRequestFailed(true);
            });
        return () => {
            cancelled = true;
        };
    }, [init]);

    const boothCode = init?.boothCode ?? null;

    const startKakao = () => {
        if (!ready || !boothCode) return;
        window.Kakao.Auth.authorize({
            redirectUri: `${window.location.origin}${REDIRECT_PATH}`,
            state: boothCode,
        });
    };

    const response = fetched ?? init?.response ?? null;
    const loading = Boolean(init?.pendingCode) && !fetched && !requestFailed;
    // SDK 가 안 떠도 이미 받은 결과는 그대로 보여 준다
    const failed = Boolean(init?.failed) || requestFailed || (sdkError && !response);
    const view =
        !init || loading ? 'loading' : boothView(response, { hasCode: Boolean(boothCode), failed });
    const copy = copyFor(view, response);

    let action = null;
    if (view === 'idle') {
        action = (
            <>
                <button
                    className={styles.mainAction}
                    data-style="kakao"
                    type="button"
                    onClick={startKakao}
                    disabled={!ready}
                >
                    <KakaoMark />
                    카카오로 쿠폰 받기
                </button>
                <p className={booth.note}>결제 정보 입력 없음 · 종료 후 자동 결제 없음</p>
            </>
        );
    } else if (view === 'registered') {
        action = (
            <>
                <a
                    className={styles.mainAction}
                    data-style="blue"
                    href={STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    <IconPlay size={20} aria-hidden="true" />
                    Google Play에서 앱 설치
                </a>
                <p className={booth.note}>Android 전용 · 측정에는 갤럭시 워치 필요</p>
            </>
        );
    } else if (view === 'error') {
        // SDK 를 못 불러왔거나 아직 준비 전이면 새로 열고, 통신 실패면 로그인부터 다시 한다
        action = (
            <button
                className={styles.mainAction}
                data-style="blue"
                type="button"
                onClick={ready ? startKakao : () => window.location.reload()}
            >
                다시 시도하기
            </button>
        );
    }

    return (
        <main className={styles.page}>
            <nav className={styles.nav} aria-label="부스 쿠폰 메뉴">
                <Link href="/easycheck" aria-label="EASYCHECK 홈으로">
                    <img
                        className={styles.logo}
                        src="/images/easycheck-logo.webp"
                        alt="EASYCHECK"
                        width="144"
                        height="27"
                    />
                </Link>
            </nav>
            <section
                className={booth.hero}
                data-view={view}
                aria-live="polite"
                aria-busy={view === 'loading'}
            >
                <div className={booth.inner}>
                    {copy.mark && (
                        <span className={booth.mark} data-kind={copy.mark} aria-hidden="true">
                            {copy.mark === 'check' ? <CheckMark size={24} /> : 'i'}
                        </span>
                    )}
                    <p className={booth.eyebrow}>전시 방문 쿠폰</p>
                    <h1 className={booth.title} data-size={copy.title.length > 1 ? 'lg' : 'md'}>
                        {copy.title.map((line) => (
                            <span key={line}>{line}</span>
                        ))}
                    </h1>
                    {copy.desc && <p className={booth.desc}>{copy.desc}</p>}
                    {copy.ticket && <Ticket {...copy.ticket} />}
                    {action && <div className={booth.actions}>{action}</div>}
                </div>
            </section>
            {copy.steps !== null && (
                <div className={booth.body}>
                    <section aria-labelledby="booth-how">
                        <h2 id="booth-how" className={styles.sectionHeading}>
                            이용 방법
                        </h2>
                        <ol className={booth.steps}>
                            {STEPS.map((step, i) => {
                                const done = i < copy.steps;
                                return (
                                    <li key={step.name} data-done={done}>
                                        <span
                                            className={booth.stepNo}
                                            aria-label={`${i + 1}단계${done ? ' 완료' : ''}`}
                                        >
                                            {done ? <CheckMark size={16} /> : i + 1}
                                        </span>
                                        <span className={booth.stepText}>
                                            <strong>{step.name}</strong>
                                            <small>{step.place}</small>
                                        </span>
                                    </li>
                                );
                            })}
                        </ol>
                        {view === 'idle' && (
                            <p className={styles.joinedNote}>
                                <strong>이미 앱에 가입하셨나요?</strong>
                                가입에 사용한 카카오 계정으로 쿠폰을 받으면 바로 적용됩니다.
                            </p>
                        )}
                    </section>
                    <p className={styles.legal}>카카오 계정당 1회 · 구독 이력이 없는 계정 대상</p>
                    <details className={styles.terms}>
                        <summary>쿠폰 유의사항</summary>
                        <ul
                            className="ml-5 list-disc space-y-1.5"
                            style={{ wordBreak: 'keep-all' }}
                        >
                            <li>쿠폰 발급 기간: {formatKstFullDate(CLAIM_END)} 23:59까지.</li>
                            <li>
                                혜택: EASYCHECK 프리미엄 {BONUS_DAYS}일 무료 이용. 무료 이용 기간이
                                남아 있는 계정은 그 기간 뒤에 {BONUS_DAYS}일이 더해집니다. 이미
                                가입한 계정은 쿠폰 등록 즉시, 새로 가입하는 계정은 가입 후 자동으로
                                적용됩니다.
                            </li>
                            <li>
                                사용 기한: {formatKstFullDate(JOIN_BY)}까지 쿠폰을 받은 카카오
                                계정으로 앱에 가입해야 합니다.
                            </li>
                            <li>대상: 카카오 계정당 1회, 구독 이력이 없는 계정에만 적용됩니다.</li>
                            <li>무료 이용 기간이 끝나도 자동으로 결제되지 않습니다.</li>
                            <li>
                                EASYCHECK 앱은 Android 전용이며 측정에는 갤럭시 워치가 필요합니다.
                            </li>
                            <li>
                                개인정보 수집·이용: 쿠폰 적용 목적으로 카카오 회원번호·닉네임을
                                수집하며, {formatKstFullDate(JOIN_BY)} 이후 파기합니다. 자세한
                                내용은{' '}
                                <Link
                                    href="/policy/privacy"
                                    className="focus-ring rounded underline underline-offset-2"
                                >
                                    개인정보처리방침
                                </Link>
                                을 참고하세요.
                            </li>
                        </ul>
                    </details>
                </div>
            )}
            <Footer />
        </main>
    );
}
