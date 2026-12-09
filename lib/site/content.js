// 납품 콘텐츠(content/)를 읽는다 — 문구·이미지·목록(JSON), 페이지 마크업(HTML), 페이지별 스타일(CSS). 빌드할 때만 실행된다.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const DIR = path.join(process.cwd(), 'content');
const cache = new Map();

function read(...parts) {
    const file = path.join(DIR, ...parts);
    if (!cache.has(file)) cache.set(file, readFileSync(file, 'utf8'));
    return cache.get(file);
}

// 한국어가 기준이고 영문은 en 아래에 둔다(영문은 글자·링크·목록·회사 정보만 따로, 사진·영상은 함께 쓴다).
export function getContent() {
    return { ...JSON.parse(read('defaults.json')), en: JSON.parse(read('defaults.en.json')) };
}

export function pageTemplate(page) {
    return read('templates', `${page}.html`);
}

export function pageCss(page) {
    // 납품 스타일 두 장 뒤에 우리 쪽 보정(site-local.css)을 덧붙인다 — 뒤에 올수록 우선한다.
    return [`${page}.css`, 'site-extra.css', 'site-local.css']
        .map((file) => read('styles', file))
        .join('\n');
}
