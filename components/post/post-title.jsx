'use client';
// 글 화면의 브라우저 탭 제목을 글 제목으로 바꾼다 — 화면에는 아무것도 그리지 않는다.
import { useEffect } from 'react';

export function PostTitle({ title }) {
    useEffect(() => {
        document.title = title;
    }, [title]);
    return null;
}
