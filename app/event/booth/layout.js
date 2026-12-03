// 부스 쿠폰 경로의 제목과 검색 제외 메타 — QR로만 들어오는 페이지라 색인하지 않는다.
export const metadata = {
    title: '전시 방문 쿠폰',
    robots: { index: false, follow: false },
};

export default function BoothLayout({ children }) {
    return children;
}
