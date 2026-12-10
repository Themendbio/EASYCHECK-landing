// 이벤트가 아닌 글(뉴스 글)이 있는데 뉴스 주소 화면이 없으면 소식 줄이 404 로 가므로 빌드를 멈춘다.
export function assertNewsRoute(posts, newsRouteExists) {
    if (newsRouteExists) return;
    const news = posts.find((p) => !p.event);
    if (news) {
        throw new Error(
            `content/posts/${news.slug}.md: 뉴스 글에는 뉴스 주소 화면이 필요하다. README 의 "소식 글 올리기"대로 뉴스 주소 화면을 함께 넣는다`,
        );
    }
}
