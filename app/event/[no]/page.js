// 번호 주소의 이벤트 안내(/event/1) — 안내 글이 있는 번호만 빌드 때 페이지로 만든다.
import { notFound } from 'next/navigation';
import { PostPage } from '../../../components/post/post-page';
import { adjacentPosts, eventPost, getPosts } from '../../../lib/posts/index';

export const dynamicParams = false;

export function generateStaticParams() {
    return getPosts()
        .filter((post) => post.role === 'guide')
        .map((post) => ({ no: String(post.event) }));
}

export default async function EventDetailPage({ params }) {
    const { no } = await params;
    const post = eventPost(Number(no), 'guide');
    if (!post) notFound();
    return <PostPage post={post} {...adjacentPosts(post)} docTitle={post.title} />;
}
