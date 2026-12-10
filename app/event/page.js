// 이벤트 목록 주소 — 화면 없이 EASYCHECK 소식 란으로 넘긴다.
import { EVENT_LIST_FORWARD } from '../../lib/events';
import { LegacyForward } from './_details/forward';

export default function EventListPage() {
    return <LegacyForward to={EVENT_LIST_FORWARD} message="EASYCHECK 소식으로 이동 중입니다." />;
}
