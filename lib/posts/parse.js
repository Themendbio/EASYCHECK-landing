// 글 파일 한 개(머리말 + 본문)를 읽어 검증하고, 여러 글을 모아 날짜순으로 정리한다.
import { ACTION_NAMES } from './actions.js';

export const CATEGORIES = ['뉴스', '특허·기술', '협력', '이벤트'];

const KEYS = [
    'title',
    'category',
    'date',
    'summary',
    'cover',
    'coverAlt',
    'coverFit',
    'action',
    'event',
    'role',
];
const COVER_FITS = ['cover', 'contain'];
const ROLES = ['guide', 'winners'];

function realDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function unquote(value) {
    return value.length >= 2 && value.startsWith('"') && value.endsWith('"')
        ? value.slice(1, -1)
        : value;
}

export function parsePost(slug, source, { coverExists = () => true } = {}) {
    const fail = (message) => {
        throw new Error(`content/posts/${slug}.md: ${message}`);
    };
    if (!/^[a-z0-9-]+$/.test(slug)) fail('글 이름은 소문자·숫자·하이픈만 쓸 수 있다');

    const match = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/.exec(source);
    if (!match) fail('첫 줄 --- 로 시작하고 --- 로 닫히는 머리말이 필요하다');

    const meta = {};
    for (const line of match[1].split(/\r?\n/)) {
        if (!line.trim()) continue;
        const colon = line.indexOf(':');
        if (colon < 1) fail(`머리말 줄을 읽을 수 없다: ${line}`);
        const key = line.slice(0, colon).trim();
        if (!KEYS.includes(key)) fail(`모르는 머리말 키: ${key}`);
        if (key in meta) fail(`머리말 키가 두 번 나온다: ${key}`);
        meta[key] = unquote(line.slice(colon + 1).trim());
    }

    for (const key of ['title', 'category', 'date']) {
        if (!meta[key]) fail(`머리말 ${key} 가 필요하다`);
    }
    if (!CATEGORIES.includes(meta.category)) fail(`모르는 분류: ${meta.category}`);
    if (!realDate(meta.date)) fail(`날짜는 실제 있는 YYYY-MM-DD 여야 한다: ${meta.date}`);

    const coverFit = meta.coverFit ?? 'cover';
    if (!COVER_FITS.includes(coverFit))
        fail(`coverFit 은 cover·contain 중 하나여야 한다: ${coverFit}`);

    if (Boolean(meta.cover) !== Boolean(meta.coverAlt)) fail('cover 와 coverAlt 는 함께 와야 한다');
    if (meta.cover) {
        if (!meta.cover.startsWith('/')) fail(`cover 는 / 로 시작해야 한다: ${meta.cover}`);
        if (!coverExists(meta.cover)) fail(`cover 그림 파일이 없다: ${meta.cover}`);
    }

    if (meta.action && !ACTION_NAMES.includes(meta.action)) fail(`모르는 action: ${meta.action}`);

    if (Boolean(meta.event) !== Boolean(meta.role)) fail('event 와 role 은 함께 와야 한다');
    let event;
    if (meta.event) {
        if (!/^\d+$/.test(meta.event)) fail(`event 는 정수여야 한다: ${meta.event}`);
        event = Number(meta.event);
        if (!ROLES.includes(meta.role))
            fail(`role 은 guide·winners 중 하나여야 한다: ${meta.role}`);
    }

    const body = match[2] ?? '';
    if (!body.trim()) fail('본문이 비어 있다');

    const post = {
        slug,
        title: meta.title,
        category: meta.category,
        date: meta.date,
        coverFit,
        body,
    };
    for (const key of ['summary', 'cover', 'coverAlt', 'action']) {
        if (meta[key]) post[key] = meta[key];
    }
    if (event !== undefined) {
        post.event = event;
        post.role = meta.role;
    }
    return post;
}

export function collectPosts(entries, { events, coverExists }) {
    const seen = new Set();
    const posts = entries.map(({ slug, source }) => {
        const post = parsePost(slug, source, { coverExists });
        if (post.event !== undefined) {
            const fail = (message) => {
                throw new Error(`content/posts/${slug}.md: ${message}`);
            };
            const event = events.find((e) => e.no === post.event);
            if (!event) fail(`없는 이벤트 번호: ${post.event}`);
            if (!event.listed) fail(`공개되지 않은 이벤트: ${post.event}`);
            if (post.role === 'winners' && !event.hasWinners)
                fail(`당첨 발표가 없는 이벤트: ${post.event}`);
            const key = `${post.event}:${post.role}`;
            if (seen.has(key)) fail(`이벤트 ${post.event} 의 ${post.role} 글이 이미 있다`);
            seen.add(key);
        }
        return post;
    });
    return posts.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
}
