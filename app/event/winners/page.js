// 옛 당첨자 발표 주소 — 외부에 공유된 주소라 번호 주소로 넘긴다.
import { LEGACY_PATHS } from '../../../lib/events';
import { LegacyForward } from '../_details/forward';

export default function LegacyWinnersPage() {
    return <LegacyForward to={LEGACY_PATHS['/event/winners']} />;
}
