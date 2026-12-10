'use client';
// 게시글 행동 영역 — 1번 경품 이벤트의 카카오 당첨 확인 카드(동작은 옛 당첨자 발표 화면에서 그대로 옮겼다).
import { useEffect, useState } from 'react';
import { EVENT, claimFormUrl } from '../../../lib/event-config';
import { useClaimClosed } from '../../../hooks/useEventClosed';
import { useKakaoSdk } from '../../../hooks/useKakaoSdk';
import styles from './action.module.css';
import { KakaoMark } from './parts';

// 카카오에 등록된 리다이렉트 주소 — 그 주소의 넘김 페이지가 state 를 보고 이 페이지로 넘겨 준다(legacyForwardUrl)
const KAKAO_REDIRECT_PATH = '/event/prereg';

async function fetchStatus(code) {
    const res = await fetch(`${EVENT.API_BASE}/events/prereg`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            redirect_uri: `${window.location.origin}${KAKAO_REDIRECT_PATH}`,
        }),
    });
    if (!res.ok) throw new Error(`prereg status failed: ${res.status}`);
    return res.json();
}

// 당첨 결과 — 등수를 가장 크게, 그 아래 기한과 양식 버튼
function WinnerResult({ status, claimClosed }) {
    const prize = EVENT.PRIZES.find((p) => p.rank === status.prize_rank);
    return (
        <div role="status">
            {/* .entry p 의 공통 글자 크기를 피하려고 카드 안 글은 div 로 둔다 */}
            <div className={styles.prize}>
                <div className={styles.prizeGreeting} style={{ wordBreak: 'keep-all' }}>
                    {status.nickname ? `${status.nickname}님, ` : ''}당첨을 축하드립니다
                </div>
                <div className={styles.prizeRank}>{status.prize_rank}등 당첨</div>
                {prize && <div className={styles.prizeName}>{prize.name}</div>}
            </div>
            {claimClosed ? (
                <p className={styles.claimText} style={{ wordBreak: 'keep-all' }}>
                    수령 정보 제출 기한이 지났습니다({EVENT.CLAIM_DEADLINE_LABEL}까지). 이벤트
                    유의사항에 따라 기한까지 제출하지 않은 당첨은 취소될 수 있습니다.
                </p>
            ) : (
                <>
                    <p className={styles.claimText} style={{ wordBreak: 'keep-all' }}>
                        경품을 받으시려면 아래 버튼을 눌러 수령 정보를 입력해 주세요.
                    </p>
                    <p className={styles.claimDeadline} style={{ wordBreak: 'keep-all' }}>
                        입력 기한 <strong>{EVENT.CLAIM_DEADLINE_LABEL}</strong>
                        <br />
                        기한까지 제출하지 않으면 당첨이 취소될 수 있습니다.
                    </p>
                    <a
                        className={styles.btn}
                        data-style="blue"
                        href={claimFormUrl(status.nickname, status.prize_rank)}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        수령 정보 입력하기
                    </a>
                </>
            )}
        </div>
    );
}

export default function PreregWinners() {
    const { ready, error } = useKakaoSdk();
    // idle | loading | done | error
    const [phase, setPhase] = useState('idle');
    const [status, setStatus] = useState(null);
    const [cancelled, setCancelled] = useState(false);
    const claimClosed = useClaimClosed();

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        // 동의를 취소하면 code 없이 ?error=access_denied 로 돌아온다
        if (!code && !params.get('error')) return;
        // 코드는 일회용 — URL 에서 즉시 제거해 새로고침 재제출을 막는다
        window.history.replaceState(null, '', EVENT.WINNERS_PATH);
        const check = async () => {
            if (!code) {
                setCancelled(true);
                return;
            }
            setPhase('loading');
            try {
                setStatus(await fetchStatus(code));
                setPhase('done');
            } catch {
                setPhase('error');
            }
        };
        check();
    }, []);

    useEffect(() => {
        if (phase !== 'done' && phase !== 'error') return;
        document.getElementById('result')?.scrollIntoView({ block: 'center' });
    }, [phase]);

    // 다른 계정으로 다시 확인할 때는 카카오 자동 로그인을 건너뛴다
    const startKakao = (switchAccount = false) => {
        if (!ready) return;
        window.Kakao.Auth.authorize({
            redirectUri: `${window.location.origin}${KAKAO_REDIRECT_PATH}`,
            state: EVENT.WINNERS_AUTH_STATE,
            ...(switchAccount ? { prompt: 'login' } : {}),
        });
    };

    const busy = phase === 'loading';
    const done = phase === 'done' && status;

    return (
        <div className={styles.card}>
            <p className={styles.state}>이벤트 종료 · 발표 완료</p>
            {!done && (
                <div className={styles.btns}>
                    <button
                        className={styles.btn}
                        data-style="kakao"
                        type="button"
                        onClick={() => startKakao()}
                        disabled={!ready || busy}
                    >
                        <KakaoMark />
                        {busy
                            ? '확인 중입니다…'
                            : phase === 'error'
                              ? '다시 시도하기'
                              : '카카오로 당첨 확인하기'}
                    </button>
                </div>
            )}
            {cancelled && (
                <p className={styles.notice} role="alert">
                    카카오 로그인 동의를 취소하셨습니다. 다시 시도해 주세요.
                </p>
            )}
            {error && (
                <p className={styles.notice} role="alert">
                    카카오 로그인 화면을 불러오지 못했습니다. 새로고침해 주세요.
                </p>
            )}
            {(busy || phase === 'error' || done) && (
                <div id="result" className={styles.entry} aria-live="polite" aria-busy={busy}>
                    {busy && <p>당첨 여부를 확인 중입니다…</p>}
                    {phase === 'error' && (
                        <p role="alert">
                            당첨 여부를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.
                        </p>
                    )}
                    {done &&
                        (status.prize_rank ? (
                            <WinnerResult status={status} claimClosed={claimClosed} />
                        ) : status.registered ? (
                            <div role="status">
                                <h2 style={{ wordBreak: 'keep-all' }}>
                                    이번 추첨에서는 당첨되지 않았습니다.
                                </h2>
                                <p>
                                    {status.nickname ? `${status.nickname}님, ` : ''}이벤트에 참여해
                                    주셔서 감사합니다.
                                </p>
                            </div>
                        ) : (
                            <div role="status">
                                <h2 style={{ wordBreak: 'keep-all' }}>
                                    이 카카오 계정으로 신청한 내역이 없습니다.
                                </h2>
                                <p>
                                    다른 카카오 계정으로 신청하셨다면 그 계정으로 다시 확인해
                                    주세요.
                                </p>
                                <button
                                    type="button"
                                    className={styles.textBtn}
                                    onClick={() => startKakao(true)}
                                    disabled={!ready}
                                >
                                    다른 카카오 계정으로 확인
                                </button>
                            </div>
                        ))}
                </div>
            )}
        </div>
    );
}
