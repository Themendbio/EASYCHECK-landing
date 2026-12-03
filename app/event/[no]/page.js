// 번호 주소의 이벤트 상세(/event/1) — 등록된 번호만 빌드 때 페이지로 만든다.
import { notFound } from 'next/navigation';
import { DETAILS } from '../_details';

export const dynamicParams = false;

export function generateStaticParams() {
    return Object.keys(DETAILS).map((no) => ({ no }));
}

export default async function EventDetailPage({ params }) {
    const { no } = await params;
    const Detail = DETAILS[no]?.Detail;
    if (!Detail) notFound();
    return <Detail />;
}
