// 번호별 이벤트 화면 — lib/events.js 의 공개 이벤트마다 상세(Detail)를, 당첨자 발표가 있으면 Winners 를 등록한다.
import PreregDetail from './prereg';
import PreregWinners from './winners';

export const DETAILS = {
    1: { Detail: PreregDetail, Winners: PreregWinners },
};
