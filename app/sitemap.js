import { EVENTS, eventPath } from '../lib/events';

export const dynamic = 'force-static';

// 색인 대상 주소 — 모두 200으로 바로 답하는 슬래시 없는 형태이며 각 페이지의 canonical과 같다.
// 이벤트 상세는 공개 이벤트의 번호 주소만 올린다(옛 주소와 QR 전용 페이지는 제외).
const PATHS = [
    { path: '/', priority: 1 },
    { path: '/easycheck', priority: 0.9 },
    { path: '/cardios', priority: 0.9 },
    { path: '/en', priority: 0.8 },
    { path: '/en/easycheck', priority: 0.8 },
    { path: '/en/cardios', priority: 0.8 },
    { path: '/event', priority: 0.7 },
    ...EVENTS.filter((e) => e.listed).map((e) => ({ path: eventPath(e.no), priority: 0.7 })),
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
