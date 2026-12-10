// content/posts/*.md 를 읽어 글 목록과 주소·앞뒤 글·소식 줄을 내놓는다. 빌드할 때만 실행된다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { EVENTS, eventPath, winnersPath } from '../events.js';
import { assertNewsRoute } from './news-route.js';
import { collectPosts } from './parse.js';

const POSTS_DIR = path.join(process.cwd(), 'content', 'posts');
const PUBLIC_DIR = path.join(process.cwd(), 'public');
const NEWS_ROUTE_FILE = path.join(
    process.cwd(),
    'app',
    '(post)',
    'easycheck',
    'news',
    '[slug]',
    'page.js',
);
const DEFAULT_ROW_IMAGE = '/assets/easycheck_watch.jpg';

let cache;

export function getPosts() {
    if (!cache) {
        const files = existsSync(POSTS_DIR)
            ? readdirSync(POSTS_DIR).filter((f) => f.endsWith('.md'))
            : [];
        const entries = files.map((file) => ({
            slug: file.slice(0, -'.md'.length),
            source: readFileSync(path.join(POSTS_DIR, file), 'utf8'),
        }));
        const posts = collectPosts(entries, {
            events: EVENTS,
            coverExists: (cover) => existsSync(path.join(PUBLIC_DIR, cover)),
        });
        // 검사를 통과한 목록만 기억한다(기억한 뒤에 검사하면 두 번째 호출부터 검사 없이 통과한다).
        assertNewsRoute(posts, existsSync(NEWS_ROUTE_FILE));
        cache = posts;
    }
    return cache;
}

export function postPath(post) {
    if (post.role === 'guide') return eventPath(post.event);
    if (post.role === 'winners') return winnersPath(post.event);
    return `/easycheck/news/${post.slug}`;
}

export function eventPost(no, role) {
    return getPosts().find((p) => p.event === no && p.role === role);
}

export function adjacentPosts(post) {
    const posts = getPosts();
    const i = posts.findIndex((p) => p.slug === post.slug);
    return { newer: posts[i - 1], older: posts[i + 1] };
}

export function postRows() {
    return getPosts().map((p) => ({
        date: p.date.slice(0, 7).replace('-', '.'),
        tag: p.category,
        title: p.title,
        image: p.cover ?? DEFAULT_ROW_IMAGE,
        fit: p.coverFit === 'contain',
        link: postPath(p),
    }));
}
