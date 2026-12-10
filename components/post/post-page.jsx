// 소식 글 한 편을 그리는 공통 양식(서버 컴포넌트) — 머리 띠·행동 영역·대표 그림·본문·앞뒤 글을 글 종류와 상관없이 같은 틀로 놓는다.
import Link from 'next/link';
import styles from './post.module.css';
import { PostTitle } from './post-title';
import { ACTIONS } from './actions';
import { renderMarkdown } from '../../lib/posts/markdown';
import { postPath } from '../../lib/posts/index';

const NEWS_LIST = '/easycheck#news';

export function PostPage({ post, newer, older, docTitle }) {
    const Action = ACTIONS[post.action];
    return (
        <main className={styles.page}>
            <PostTitle title={docTitle} />
            <article>
                <header className={styles.top} data-cover={post.cover ? 'true' : 'false'}>
                    <div className={styles.bandBg} aria-hidden="true" />
                    <div className={styles.head}>
                        <a href={NEWS_LIST} className={styles.back}>
                            <span aria-hidden="true">‹</span>
                            EASYCHECK 소식
                        </a>
                        <p className={styles.meta}>
                            <span className={styles.cat}>{post.category}</span>
                            <span className={styles.dot} aria-hidden="true">
                                ·
                            </span>
                            <time dateTime={post.date}>{post.date.replaceAll('-', '.')}</time>
                        </p>
                        <h1 className={styles.title}>{post.title}</h1>
                        {post.summary && <p className={styles.summary}>{post.summary}</p>}
                    </div>
                    {Action && (
                        <div className={styles.actionSlot}>
                            <Action />
                        </div>
                    )}
                    {post.cover && (
                        <div className={styles.cover} data-fit={post.coverFit}>
                            {/* 정적 내보내기라 이미지 최적화가 없고, 크기는 비율 상자가 정한다 */}
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={post.cover} alt={post.coverAlt ?? ''} />
                        </div>
                    )}
                </header>
                <div className={styles.col}>
                    <div
                        className={styles.prose}
                        dangerouslySetInnerHTML={{ __html: renderMarkdown(post.body) }}
                    />
                    <nav className={styles.pager} aria-label="다른 글">
                        {older && (
                            <Link href={postPath(older)} className={styles.pagerLink}>
                                <span>이전 글</span>
                                {' '}
                                {older.title}
                            </Link>
                        )}
                        {newer && (
                            <Link href={postPath(newer)} className={styles.pagerLink}>
                                <span>다음 글</span>
                                {' '}
                                {newer.title}
                            </Link>
                        )}
                        <a href={NEWS_LIST} className={styles.toList}>
                            소식 목록으로
                        </a>
                    </nav>
                </div>
            </article>
        </main>
    );
}
