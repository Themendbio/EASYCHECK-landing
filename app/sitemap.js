import { getPosts, postPath } from '../lib/posts';

export const dynamic = 'force-static';

// 색인 대상 주소 — 모두 200으로 바로 답하는 슬래시 없는 형태이며 각 페이지의 canonical과 같다.
// 글 주소는 글 파일에서 나오며 이벤트 목록·옛 주소·QR 전용 페이지는 올리지 않는다.
const PATHS = [
    { path: '/', priority: 1 },
    { path: '/easycheck', priority: 0.9 },
    { path: '/cardios', priority: 0.9 },
    { path: '/en', priority: 0.8 },
    { path: '/en/easycheck', priority: 0.8 },
    { path: '/en/cardios', priority: 0.8 },
    ...getPosts().map((post) => ({ path: postPath(post), priority: 0.7 })),
    { path: '/policy/privacy', priority: 0.3 },
    { path: '/policy/account-deletion', priority: 0.3 },
];

export default function sitemap() {
    return PATHS.map(({ path, priority }) => ({
        url: `https://themendbio.com${path}`,
        lastModified: new Date(),
        changeFrequency: 'monthly',
        priority,
    }));
}
