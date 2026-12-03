// 옛 경품 이벤트 주소 — 카카오 로그인이 돌아오는 등록 주소이기도 해서 지우지 않고 번호 주소로 넘긴다.
import { LEGACY_PATHS } from '../../../lib/events';
import { LegacyForward } from '../_details/forward';

export default function LegacyPreregPage() {
    return <LegacyForward to={LEGACY_PATHS['/event/prereg']} />;
}
