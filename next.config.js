/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  // 미리 만든 HTML 이 이벤트의 진행 중/종료를 빌드 시각 기준으로 그리게 한다(hooks/useEventClosed.js)
  env: { NEXT_PUBLIC_BUILD_TIME: String(Date.now()) },
  // 문서 틀이 여러 개라 없는 주소의 404 를 app/global-not-found.js 한 곳에서 그린다
  experimental: { globalNotFound: true },
};

export default nextConfig;
