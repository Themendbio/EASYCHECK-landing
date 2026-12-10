'use client';
// 게시글 행동 영역 — 1번 경품 이벤트의 카카오 신청·참여 현황 확인 카드(동작은 옛 이벤트 화면에서 그대로 옮겼다).
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { EVENT } from '../../../lib/event-config';
import { eventPath } from '../../../lib/events';
import { useEventClosed } from '../../../hooks/useEventClosed';
import { useKakaoSdk } from '../../../hooks/useKakaoSdk';
import { IconPlay } from '../../icons';
import styles from './action.module.css';
import { KakaoMark, CheckMark } from './parts';

// 카카오 인가 코드 발급·교환에 쓰는 리다이렉트 주소 — 두 곳이 반드시 같아야 교환이 성공한다.
// 카카오 콘솔에 등록된 값이라 번호 주소로 옮긴 뒤에도 그대로 쓴다. 그 주소의 넘김 페이지가 코드를 들고 이 화면으로 온다.
const KAKAO_REDIRECT_PATH = '/event/prereg';
const PAGE_PATH = eventPath(1);

// 응모/조회 공용 — 인가 코드를 서버로 보내 상태를 받는다
async function submitCode(code) {
    const res = await fetch(`${EVENT.API_BASE}/events/prereg`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            code,
            redirect_uri: `${window.location.origin}${KAKAO_REDIRECT_PATH}`,
        }),
    });
    if (!res.ok) throw new Error(`prereg failed: ${res.status}`);
    return res.json();
}

// 마감 뒤 당첨 확인과 수령 정보 입력은 당첨자 발표 페이지에서 한다
function WinnersLink() {
    return (
        <Link href={EVENT.WINNERS_PATH} className={styles.btn} data-style="blue">
            당첨자 발표 페이지에서 당첨 확인하기
        </Link>
    );
}

export default function PreregApply() {
    const { ready, error } = useKakaoSdk();
    // idle | loading | done | error
    const [phase, setPhase] = useState('idle');
    const [status, setStatus] = useState(null);
    // 카카오 동의 화면에서 취소하고 돌아온 경우
    const [cancelled, setCancelled] = useState(false);
    // 마감 판정 — 정적 export 는 빌드 시각 기준으로 프리렌더되고 hydration 이후 방문자 시각으로 다시 계산한다
    const pastDeadline = useEventClosed() || Boolean(status?.closed);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const code = params.get('code');
        // 동의를 취소하면 code 없이 ?error=access_denied 로 돌아온다 — URL 을 정리하고 상황을 알린다
        if (!code && !params.get('error')) return;
        // 코드는 일회용 — URL 에서 즉시 제거해 새로고침 재제출을 막는다
        window.history.replaceState(null, '', PAGE_PATH);
        // 당첨자 페이지와 같은 흐름 — 콜백 처리 결과를 상태에 반영한다
        const check = async () => {
            if (!code) {
                setCancelled(true);
                return;
            }
            setPhase('loading');
            try {
                setStatus(await submitCode(code));
                setPhase('done');
            } catch {
                setPhase('error');
            }
        };
        check();
    }, []);

    // 카카오에서 돌아오면 화면은 최상단이라 결과가 폴드 아래에 있다 — 결과가 그려진 뒤 그 영역으로 이동시킨다
    useEffect(() => {
        if (phase !== 'done' && phase !== 'error') return;
        document.getElementById('entry')?.scrollIntoView({ block: 'center' });
    }, [phase]);

    const startKakao = () => {
        if (!ready) return;
        window.Kakao.Auth.authorize({
            redirectUri: `${window.location.origin}${KAKAO_REDIRECT_PATH}`,
        });
    };

    const registered = Boolean(status?.registered);
    const confirmed = Boolean(status?.entry_confirmed);
    const busy = phase === 'loading';
    const canCheck = ready && !busy;
    const showInstall = registered && !confirmed && !pastDeadline;
    const deadlineDate = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Seoul',
        month: '2-digit',
        day: '2-digit',
    })
        .format(new Date(EVENT.PREREG_DEADLINE))
        .replace('/', '.');
    const announcementDate = EVENT.ANNOUNCEMENT_LABEL.match(/(\d+)월\s*(\d+)일/);
    const announcementShort = announcementDate
        ? `${announcementDate[1].padStart(2, '0')}.${announcementDate[2].padStart(2, '0')}`
        : EVENT.ANNOUNCEMENT_LABEL;

    return (
        <div className={styles.card}>
            {pastDeadline && <p className={styles.state}>종료된 이벤트</p>}
            <div className={styles.dates}>
                <div>
                    <span>응모 마감</span>
                    <strong aria-label={EVENT.DEADLINE_LABEL}>{deadlineDate}</strong>
                    <small>23:59 · 한국시간</small>
                </div>
                <div>
                    <span>당첨자 발표</span>
                    <strong aria-label={EVENT.ANNOUNCEMENT_LABEL}>{announcementShort}</strong>
                    <small>이 페이지·카카오톡 채널</small>
                </div>
            </div>
            <div className={styles.btns}>
                {showInstall ? (
                    <a
                        className={styles.btn}
                        data-style="blue"
                        href={EVENT.PLAY_STORE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <IconPlay size={20} aria-hidden="true" />
                        Google Play에서 앱 설치
                    </a>
                ) : (
                    <button
                        className={styles.btn}
                        data-style={pastDeadline || confirmed ? 'blue' : 'kakao'}
                        type="button"
                        onClick={startKakao}
                        disabled={!canCheck}
                    >
                        {!pastDeadline && !confirmed && <KakaoMark />}
                        {busy
                            ? '확인 중입니다…'
                            : pastDeadline || confirmed
                              ? '내 참여 현황 확인'
                              : phase === 'error'
                                ? '다시 시도하기'
                                : '카카오로 신청하기'}
                    </button>
                )}
                {!pastDeadline && !confirmed && (
                    <button
                        className={styles.btn}
                        type="button"
                        onClick={startKakao}
                        disabled={!canCheck}
                    >
                        내 참여 현황 확인
                    </button>
                )}
            </div>
            <p className={styles.hint}>
                이벤트 신청과 앱 가입은 같은 카카오 계정으로 진행해 주세요.
            </p>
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
            <div id="entry" className={styles.entry} aria-live="polite" aria-busy={busy}>
                {phase === 'idle' && pastDeadline && (
                    <>
                        <h2>이벤트 신청이 마감되었습니다.</h2>
                        <p>
                            당첨자 발표가 완료되었습니다. 신청한 카카오 계정으로 당첨 여부를 확인해
                            주세요.
                        </p>
                        <WinnersLink />
                    </>
                )}
                {busy && <p>참여 현황을 확인 중입니다…</p>}
                {phase === 'error' && (
                    <p role="alert">참여 현황을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
                )}
                {phase === 'done' && status && (
                    <div role="status">
                        {!status.registered && status.closed ? (
                            <p className={styles.resultTitle}>이벤트 신청이 마감되었습니다.</p>
                        ) : (
                            <>
                                <span aria-hidden="true" className={styles.check}>
                                    <CheckMark size={22} />
                                </span>
                                <p className={styles.resultTitle} style={{ wordBreak: 'keep-all' }}>
                                    {status.nickname ? `${status.nickname}님, ` : ''}
                                    {status.prize_rank
                                        ? `${status.prize_rank}등에 당첨되었습니다.`
                                        : '이벤트 신청이 확인되었습니다.'}
                                </p>
                                <p className={styles.resultText} style={{ wordBreak: 'keep-all' }}>
                                    {status.prize_rank
                                        ? `경품은 ${
                                              EVENT.PRIZES.find((p) => p.rank === status.prize_rank)
                                                  ?.name ?? '경품'
                                          }입니다. 수령 정보는 당첨자 발표 페이지에서 입력해 주세요.`
                                        : status.entry_confirmed
                                          ? '앱 가입과 기본 정보 입력이 확인되어 추첨 대상이 되었습니다.'
                                          : status.closed
                                            ? '마감일까지 같은 카카오 계정의 앱 가입과 기본 정보 입력이 확인되지 않아 추첨 대상에 포함되지 않았습니다.'
                                            : pastDeadline
                                              ? '신청이 마감되었습니다. 앱 가입 확인 여부는 ‘내 참여 현황 다시 확인’을 눌러 확인해 주세요.'
                                              : `${EVENT.DEADLINE_LABEL}까지 같은 카카오 계정으로 앱 가입과 기본 정보 입력을 완료하면 추첨 대상이 됩니다.`}
                                </p>
                                {!status.entry_confirmed && !status.closed && pastDeadline && (
                                    <button
                                        type="button"
                                        onClick={startKakao}
                                        disabled={!ready}
                                        className={styles.textBtn}
                                    >
                                        내 참여 현황 다시 확인
                                    </button>
                                )}
                                {status.prize_rank && <WinnersLink />}
                                <div className={styles.btns}>
                                    {/* 가입 미완이면 다음 행동인 앱 설치를 바로 잇는다 — 채널 추가보다 앞 */}
                                    {!status.entry_confirmed && !pastDeadline && (
                                        <a
                                            href={EVENT.PLAY_STORE_URL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.btn}
                                            data-style="blue"
                                        >
                                            <IconPlay size={18} aria-hidden="true" />
                                            Google Play에서 앱 설치
                                        </a>
                                    )}
                                    {EVENT.KAKAO_CHANNEL_URL && (
                                        <a
                                            href={EVENT.KAKAO_CHANNEL_URL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className={styles.btn}
                                            data-style="kakao"
                                        >
                                            <KakaoMark />
                                            카카오톡 채널 추가
                                        </a>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
