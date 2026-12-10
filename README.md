# EasyCheck 웹사이트

Next.js App Router 기반 소개·응모·정책 사이트다. [next.config.js](next.config.js)의 `output: 'export'` 설정으로 정적 파일을 생성한다.

```sh
npm ci
npm run dev
npm test
npm run lint
npm run build
```

개발 화면은 `http://localhost:3000`, 빌드 결과는 `out/`이다. 명령·버전은 [package.json](package.json)과 lockfile을 따른다.

- 소개 화면은 `app/`, 공개 개인정보처리방침·탈퇴 안내는 `app/policy/`에서 관리한다. 오래된 Word 방침을 공개 정본으로 사용하지 않는다.
- API·행사 링크는 [event-config.js](lib/event-config.js), 폭염 API는 [Pages Function](functions/api/heatwave.js)이 기준이다. 후자는 Cloudflare 런타임의 `KMA_API_KEY`가 필요하다. Next 개발 서버만으로 이 함수를 실행한 것으로 보지 않는다. 비밀값을 정적 산출물에 넣지 않는다.
- 정책1.3의 10월2일 게시 기록과 운영 삭제 적용은 프로젝트 문서 저장소의 상태·RETENTION 절차를 따른다. 문서 수정이나 웹 빌드 성공은 게시 완료가 아니다.
- 배포 대상과 게시 상태는 실제 호스팅 설정·공개 응답으로 확인한다. 빌드 산출물 업로드는 별도 승인된 범위에서 진행한다.
- Next.js 변경 작업은 [AGENTS.md](AGENTS.md)를 따른다.

## 소식 글 올리기

EASYCHECK 소식 란의 글은 `content/posts/<글 이름>.md` 파일 하나로 올린다. 글 이름은 소문자·숫자·하이픈만 쓰며 주소와 이어진다. 소식 란의 줄은 글에서 자동으로 만들어지므로 따로 목록을 고치지 않는다. 읽고 검증하는 코드는 [lib/posts/](lib/posts/)다.

글은 첫 줄 `---`, `키: 값` 줄들, 닫는 `---`, 그 아래 본문(마크다운) 순서다. 값은 한 줄이며 큰따옴표로 감싸도 된다. 쓸 수 있는 키는 아래뿐이고 그 밖의 키는 오류다.

- 필수: `title`(제목), `category`(`뉴스`·`특허·기술`·`협력`·`이벤트` 중 하나), `date`(실제 있는 `YYYY-MM-DD`). 본문도 비어 있으면 안 된다.
- 선택: `summary`(요약), `cover`(`/`로 시작하는 `public/` 안 그림 경로)와 `coverAlt`(그림 설명, 둘은 함께 적는다), `coverFit`(`cover` 또는 `contain`), `action`(`prereg-apply` 또는 `prereg-winners`, 글 위쪽 행동 영역).
- 이벤트 글: `event`(번호)와 `role`(`guide` 안내, `winners` 당첨 발표)을 함께 적는다. 번호는 [lib/events.js](lib/events.js)에 먼저 두어야 하며, 공개된 이벤트여야 하고, `winners` 는 당첨 발표가 있는 이벤트만 쓴다. 같은 번호·역할의 글은 하나뿐이다. 이벤트 글은 `/event/<번호>`, `/event/<번호>/winners` 로 열린다.

잘못 적으면 빌드가 해당 글 파일 이름과 이유를 알리며 멈춘다. 글 파일은 프로세스가 시작할 때 한 번만 읽으므로, 개발 서버에서 글 파일을 고친 뒤에는 개발 서버를 다시 시작한다. 올린 뒤에는 `npm test`와 `npm run build`로 확인한다.

### 첫 뉴스 글(이벤트가 아닌 글)을 올릴 때 함께 넣을 것

뉴스 글의 주소 화면(`/easycheck/news/<글 이름>`)은 아직 없다. 정적 내보내기(`output: 'export'`)에서 `generateStaticParams` 결과가 0건인 가변 주소는 빌드 오류로 막히는데, 지금은 이벤트가 아닌 글이 0편이기 때문이다. 첫 글을 올릴 때 다음 두 파일을 함께 만든다.

- `app/(post)/layout.js` — `app/event/layout.js`와 같은 내용.
- `app/(post)/easycheck/news/[slug]/page.js` — `dynamicParams = false`, `generateStaticParams` 는 이벤트 글이 아닌 글의 `slug`, 화면은 ``<PostPage … docTitle={`${post.title} | EASYCHECK`} />``.
