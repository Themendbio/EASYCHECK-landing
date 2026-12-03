'use client';
// 전시 부스 QR로 열리는 쿠폰 등록 화면 — 카카오 로그인 뒤 서버 결과에 따라 화면 하나를 보여 준다.
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { EVENT } from '../../../lib/event-config';
import {
    boothView,
    formatKstDate,
    isBoothResponse,
    parseBoothReturn,
} from '../../../lib/booth-coupon';
import { useKakaoSdk } from '../../../hooks/useKakaoSdk';
import styles from '../prereg/event.module.css';
import booth from './booth.module.css';

const { REDIRECT_PATH, STORE_URL } = EVENT.BOOTH;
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

// 상태별 문구 — 표에 없는 칸은 비워 둔다
function copyFor(view, response) {
    const lead = nicknameLead(response?.nickname);
    switch (view) {
        case 'idle':
            return {
                head: '전시 방문 쿠폰',
                big: '프리미엄 30일 더',
                desc: '카카오로 등록해 두면, 앱에 가입할 때 무료 체험이 30일 더 길어져요.',
            };
        case 'registered':
            return {
                head: '쿠폰이 등록됐어요',
                big: `${formatKstDate(response?.join_by)}까지 가입`,
                desc: `${lead}같은 카카오 계정으로 앱에 가입하면 자동으로 적용돼요.`,
            };
        case 'activated':
            return {
                head: '쿠폰이 적용됐어요',
                big: `${formatKstDate(response?.free_until)}까지 무료`,
                desc: `${lead}앱을 다시 열어 확인해 주세요.`,
            };
        case 'subscribed':
            return {
                head: '전시 방문 쿠폰',
                big: '이미 구독 중이에요',
                desc: '이 쿠폰은 무료 체험 기간에만 쓸 수 있어요.',
            };
        case 'expired': {
            const date = formatKstDate(response?.join_by);
            return {
                head: '전시 방문 쿠폰',
                big: '쿠폰 기한이 지났어요',
                desc: date ? `${date}까지 가입해야 쓸 수 있는 쿠폰이었어요.` : '',
            };
        }
        case 'closed':
            return {
                head: '전시 방문 쿠폰',
                big: '쿠폰 등록이 끝났어요',
                desc: '전시 기간에만 받을 수 있는 쿠폰이에요.',
            };
        case 'invalid_code':
            return {
                head: '전시 방문 쿠폰',
                big: '부스의 QR로 들어와 주세요',
                desc: '이 주소로는 쿠폰을 받을 수 없어요.',
            };
        case 'error':
            return {
                head: '전시 방문 쿠폰',
                big: '잠시 후 다시 해 주세요',
                desc: '연결이 원활하지 않아요.',
            };
        default:
            return { head: '전시 방문 쿠폰', big: '확인하고 있어요', desc: '' };
    }
}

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
                    카카오로 쿠폰 받기
                </button>
                <p className={booth.note}>카드 등록 없음 · 끝나도 자동 결제되지 않아요</p>
            </>
        );
    } else if (view === 'registered') {
        action = (
            <a
                className={styles.mainAction}
                data-style="blue"
                href={STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
            >
                앱 설치하기
            </a>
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
                다시 시도
            </button>
        );
    }

    return (
        <main className={styles.page}>
            <nav className={styles.nav} aria-label="부스 쿠폰 메뉴">
                <Link href="/" aria-label="EASYCHECK 홈으로">
                    <img
                        className={styles.logo}
                        src="/images/easycheck-logo.webp"
                        alt="EASYCHECK"
                        width="144"
                        height="27"
                    />
                </Link>
            </nav>
            <section className={booth.screen} aria-live="polite" aria-busy={view === 'loading'}>
                <div className={booth.inner}>
                    <p className={booth.head}>{copy.head}</p>
                    <h1 className={booth.big}>{copy.big}</h1>
                    {copy.desc && <p className={booth.desc}>{copy.desc}</p>}
                    {action && <div className={booth.actions}>{action}</div>}
                    {view === 'idle' && (
                        <p className={`${styles.legal} ${booth.legal}`}>
                            쿠폰을 계정에 연결하려고 카카오 회원번호와 닉네임을 받아요. 쿠폰 기한이
                            지나면 지워요.
                        </p>
                    )}
                </div>
            </section>
        </main>
    );
}
