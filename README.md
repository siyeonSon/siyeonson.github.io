# 손시연의 개발 블로그

[홈페이지](https://siyeonson.github.io/) · [블로그](https://siyeonson.github.io/blog/)

홈페이지에는 경력과 프로젝트, 최근 글을 소개합니다. 블로그에는 개발 과정에서 마주친 문제와 해결 과정, 프로젝트 회고, 개발자로서의 생각을 기록합니다.

Astro와 TypeScript로 만들었습니다. 빌드할 때 Markdown 글을 HTML로 변환하고 GitHub Pages에 배포합니다.

## 로컬에서 실행하기

Node.js 24와 npm을 사용합니다. nvm을 쓴다면 저장소 루트에서 `nvm use`로 `.nvmrc`에 지정한 버전을 선택하세요.

```sh
npm ci
npm run dev
```

브라우저에서 [홈](http://127.0.0.1:4321/)과 [글 목록](http://127.0.0.1:4321/blog/)을 확인할 수 있습니다.

## 글 추가하기

`src/content/posts/post-template.md`를 복사해 같은 폴더에 새 Markdown 파일을 만듭니다. 파일명이 글 주소에 들어갑니다. 예를 들어 `my-first-post.md`의 주소는 `/blog/my-first-post/`입니다.

```markdown
---
title: "글 제목"
date: "2026-12-14"
description: "글을 소개하는 짧은 문장"
publish: false
---

여기에 본문을 작성합니다.
```

- `title`과 `date`는 필수이고 `description`은 선택 사항입니다.
- `publish: true`인 글만 사이트에 표시됩니다. `date`는 표시와 정렬에만 쓰이므로 미래 날짜를 입력해도 예약 발행되지 않습니다.
- 본문에는 표준 Markdown 링크와 블로그용 공개 이미지 주소를 사용합니다.

**공개 저장소이므로 `publish: false`인 파일도 커밋해 올리면 누구나 읽을 수 있습니다.** 비공개 초안은 저장소 밖에 보관하세요.

## 사이트 수정하기

| 항목 | 파일 |
| --- | --- |
| 자기소개와 경력 | `src/pages/index.astro` |
| 프로젝트와 연락처 | `src/lib/site.ts` |
| 프로필 사진 | `src/assets/profile.jpg` |
| 글 목록과 상세 페이지 | `src/pages/blog/` |
| 공통 스타일 | `src/styles/site.css` |

## 확인하고 배포하기

```sh
npm test
npm run check
npm run build
npm run preview
```

미리보기에서 빌드 결과를 확인한 뒤 공개할 변경 사항을 `main`에 푸시합니다. 배포는 수동으로 실행합니다.

1. [Publish blog 워크플로](https://github.com/siyeonSon/siyeonson.github.io/actions/workflows/pages.yml)에서 **Run workflow**를 선택합니다.
2. 브랜치를 `main`으로 지정하고 실행합니다.
3. `build`와 `deploy`가 완료되면 [배포된 사이트](https://siyeonson.github.io/)에서 변경 사항을 확인합니다.

GitHub CLI를 사용한다면 아래 명령으로 같은 워크플로를 실행할 수 있습니다.

```sh
gh workflow run pages.yml --ref main
```
