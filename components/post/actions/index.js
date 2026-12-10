// 글 파일의 행동 영역 이름을 그 자리에 그릴 클라이언트 컴포넌트(인자 없음)로 잇는 목록.
import PreregApply from './prereg-apply';
import PreregWinners from './prereg-winners';

export const ACTIONS = {
    'prereg-apply': PreregApply,
    'prereg-winners': PreregWinners,
};
