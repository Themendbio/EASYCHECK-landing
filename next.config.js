/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  // 미리 만든 HTML 이 이벤트의 진행 중/종료를 빌드 시각 기준으로 그리게 한다(hooks/useEventClosed.js)
  env: { NEXT_PUBLIC_BUILD_TIME: String(Date.now()) },
};

export default nextConfig;
