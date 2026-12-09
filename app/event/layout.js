// /event 하위 화면의 문서 틀 — 이벤트는 EASYCHECK 서비스 틀을 쓴다.
import { ServiceRoot } from '../../components/service-root';

export default function EventLayout({ children }) {
    return <ServiceRoot>{children}</ServiceRoot>;
}
