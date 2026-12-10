// 번호 주소의 당첨자 발표(/event/1/winners) — 발표 글이 있는 번호만 빌드 때 페이지로 만든다.
import { notFound } from 'next/navigation';
import { PostPage } from '../../../../components/post/post-page';
import { adjacentPosts, eventPost, getPosts } from '../../../../lib/posts/index';

export const dynamicParams = false;

export function generateStaticParams() {
    return getPosts()
        .filter((post) => post.role === 'winners')
        .map((post) => ({ no: String(post.event) }));
}

export default async function EventWinnersPage({ params }) {
    const { no } = await params;
    const post = eventPost(Number(no), 'winners');
    if (!post) notFound();
    return <PostPage post={post} {...adjacentPosts(post)} docTitle={post.title} />;
}
