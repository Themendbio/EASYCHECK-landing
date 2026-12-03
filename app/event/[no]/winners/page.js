// 번호 주소의 당첨자 발표(/event/1/winners) — 발표 화면이 등록된 번호만 빌드 때 페이지로 만든다.
import { notFound } from 'next/navigation';
import { DETAILS } from '../../_details';

export const dynamicParams = false;

export function generateStaticParams() {
    return Object.keys(DETAILS)
        .filter((no) => DETAILS[no].Winners)
        .map((no) => ({ no }));
}

export default async function EventWinnersPage({ params }) {
    const { no } = await params;
    const Winners = DETAILS[no]?.Winners;
    if (!Winners) notFound();
    return <Winners />;
}
