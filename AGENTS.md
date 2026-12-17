# goose-manager 작업 지침

변경할 파일과 같은 기능을 구현한 인접 파일을 먼저 확인한다. 기존 컴포넌트와 스타일을 재사용하고 작업과 관계없는 파일은 일괄 포맷하지 않는다.

## 작업할 파일 찾기

goose-manager는 goose-api를 관리하는 Vue 3 앱이다. [README](README.md)에 따라 Bun과 `.env.local`을 준비하고 `bun run dev`로 서버와 Vite를 실행한다. `PORT_CLIENT` 포트의 **개발 전용 `/guide/`** 에서 버튼, 폼, 아이콘, 목록, 모달 예시를 볼 수 있다. [가이드 소스](client/pages/guide/)에서 사용 예를 찾고 실제 기능 화면에서 배치와 동작을 확인한다.

| 작업 | 먼저 볼 파일과 역할 |
| --- | --- |
| 경로와 레이아웃 | [라우트 정의](client/router/map.js)에서 페이지와 메뉴 활성 상태(`meta.active`)를 찾는다. [app.vue](client/app.vue)는 `meta.layout`에 따라 기본 레이아웃 또는 `blank`를 선택한다. |
| 페이지 구성과 이동 | [생성](client/pages/json/create.vue)과 [수정](client/pages/json/edit.vue) 페이지는 `PageHeader`와 공통 `Post`를 조합한다. 페이지에서 모드와 대상 번호를 넘기고 저장 후 이동을 처리한다. |
| 기능별 UI | [JSON 폼](client/components/pages/json/post.vue)처럼 특정 기능에서 공유하는 폼과 필터는 `client/components/pages/<기능>/`에서 찾는다. 여러 기능이 쓰는 UI는 `client/components/`의 종류별 폴더와 해당 `index.js`의 내보내기를 확인한다. |
| 조회와 저장 | [JSON 데이터 처리](client/structure/json/post.js)처럼 요청과 응답 변환은 `client/structure/<기능>/`, 공통 요청 처리는 [api.js](client/libs/api.js)를 확인한다. |

## 해상도와 레이아웃

- 매니저는 `client/scss/main.scss`의 최소 너비 768px을 기준으로 하는 데스크톱 UI다. 사용자가 별도로 요청하지 않으면 모바일용 미디어 쿼리, 화면 폭에 따른 요소 숨김·열 재배치, 가변 여백을 추가하지 않는다.
- 같은 종류의 기존 화면에서 폼 너비, 버튼 배치, 모달 크기와 스크롤 방식을 확인하고 따른다. 긴 텍스트 줄바꿈과 창 높이에 따른 스크롤은 유지한다.

[전역 스타일](client/scss/main.scss)과 [기본 레이아웃](client/layouts/default.scss)의 기준은 다음과 같다.

| 대상 | 기준 | 적용 위치 |
| --- | --- | --- |
| 화면 | 최소 너비 768px | `body`에 적용한다. 전역 최소 높이 지정은 없다. |
| 상단 헤더 | 높이 42px | `--size-header-height`를 쓰고 스크롤 시 상단에 유지한다. |
| 본문 | 좌우 각 60px, 최대 너비 920px | `.container`의 `--size-side-padding`과 `.container__wrap`의 `--size-content-body`로 가운데 정렬한다. |
| 넓은 콘텐츠 | 최대 너비 1440px | 기존 `.content-over` 또는 `.container-over`와 `--size-content-large`를 확인한다. |

너비 768px에서 기본 본문에 쓸 수 있는 폭은 스크롤바를 제외하기 전 648px이다. 본문에 920px을 고정하거나 페이지 안에 좌우 여백을 중복 적용하지 않는다. 기존 `responsive(tablet)`은 768px **이상**에 적용된다.

## 화면별 컴포넌트 사용

- **[목록](client/pages/json/index.vue)** — `PageHeader` 아래에 필요하면 `CategoryTab`을 둔다. `IndexWithFilter`의 `#content`에는 로딩 중 `Loading`, 결과가 있으면 `Items`와 `Card`, 비어 있으면 `Empty`를 표시한다. `#filter`에는 기능별 필터를 넣는다. `Paginate`의 현재 페이지와 분류 선택은 라우트 쿼리에 맞춘다.
- **[입력 폼](client/pages/guide/fieldset.vue)** — `<form @submit.prevent="onSubmit">` 안에서 `Fieldset`으로 입력을 묶고 `Field`의 `for`와 입력의 `id`를 맞춘다. `FormInput`, `FormSelect`, `FormTag` 등에 `v-model`을 연결하고 보충 설명은 `Help`에 넣는다.
- **[버튼](client/pages/guide/button.vue)** — 페이지 하단 `Controller`의 `#left`에 뒤로가기나 보조 작업을, `#right`에 주요 작업을 둔다. 관련 버튼은 `ButtonGroup`으로 묶는다. 공개 토큰 폼처럼 작은 대화상자는 `#center`에 닫기와 제출을 함께 둔다. 제출용 `ButtonBasic`은 `type="submit"`, `color="key"`를 쓰고 처리 중에는 비활성화하고 회전하는 `loader` 아이콘을 표시한다.
- **[모달](client/pages/guide/modal.vue)** — `<teleport to="#modals">` 안에 `Modal`을 두고 부모가 `:open`과 `@close`로 상태를 관리한다. 일반 창은 `mode="window"`와 `ModalWindow`, 파일 매니저처럼 전체 공간이 필요한 화면은 `mode="full"`을 참고한다. [Modal](client/components/modal/index.vue)의 `scroll`은 배경 스크롤 위치 복원, [ModalWindow](client/components/modal/window.vue)의 `scroll`은 창 내부 스크롤을 제어한다.

## 코드 컨벤션

- [.editorconfig](.editorconfig)에 따라 UTF-8, LF, 공백 2칸, 파일 끝 개행을 사용한다. Markdown 외에는 줄 끝 공백을 제거한다.
- Vue 단일 파일 컴포넌트는 보통 템플릿, `<script setup>`, 스타일 순이다. 기존 파일의 상대 경로나 `@/`(`client/`) import 방식을 따르고 파일 확장자를 적는다.
- JSON 폼에서는 여러 상태를 `reactive`로 묶고 템플릿 참조는 `$editor`, 계산값은 `_isEdit`, 이벤트 처리기는 `onSubmit`처럼 이름 짓는다. 공통 상태는 [app.vue](client/app.vue)가 제공하는 `auth`, `current`, `preference`, `error` 중 필요한 값을 `inject`한다.
- 스타일은 인접 파일처럼 같은 이름의 [SCSS](client/pages/json/index.scss)를 `scoped`로 연결하거나 컴포넌트 안에 작성한다. 전역 색상·폰트 변수와 컴포넌트가 제공하는 `--input-width`, `--modal-window-width` 등을 먼저 확인한다.

### Vue 템플릿

- 들여쓰기는 `.editorconfig`에 따라 공백 2칸을 사용한다. 최상위 `<template>` 바로 아래의 루트 요소는 들여쓰지 않는다.
- 짧은 속성 1~3개는 한 줄에 둘 수 있다. 속성이 4개 이상이거나 표현식이 길면 태그명 다음에서 줄을 바꾼다. `v-if`, `v-model`, 바인딩, 이벤트, 값 없는 속성도 각각 한 개로 센다.
- 여러 줄로 작성할 때는 태그명보다 2칸 들여쓰고 **한 줄에 속성 하나만** 쓴다. 첫 줄에는 태그명만 둔다. 마지막 속성 뒤에 공백 없이 `>` 또는 `/>`를 붙인다.
- 여러 줄로 연 버튼은 본문을 다음 줄에 들여쓰고 닫는 태그를 시작 태그와 같은 열에 둔다.

```vue
<Field label="현재 비밀번호" for="key-password">
  <FormInput
    id="key-password"
    type="password"
    v-model="password"
    required
    autocomplete="current-password"
    placeholder="현재 비밀번호를 입력하세요."/>
</Field>
<ButtonBasic type="submit" color="key" :disabled="busy">
  저장
</ButtonBasic>
```

기존 예시는 [JSON 편집 폼](client/components/pages/json/post.vue)과 [공개 토큰 폼](client/components/pages/auth/post-token.vue)을 참고한다.

## 테스트 파일

- 새 테스트 파일은 프로젝트 루트의 `test/` 아래에만 만든다. `tests/`는 사용하지 않는다.
- [account.test.js](test/account.test.js)처럼 파일명은 `<기능명>.test.js` 형식으로 작성한다.

## 스크립트와 검토

- JavaScript에서는 작은따옴표를 쓰고 문장 끝 세미콜론은 생략한다. 함수 선언과 여러 줄 제어문은 여는 중괄호를 다음 줄에 둔다. 화살표 함수는 기존 코드처럼 같은 줄에서 블록을 연다.
- 마무리할 때 새 파일과 수정한 파일의 템플릿을 모두 확인한다. 여러 줄 태그에서 속성이 한 줄에 섞여 있거나 닫는 기호가 별도 줄로 분리되지 않았는지 살펴본다.
- UI 변경 시 너비 768px과 넓은 창에서 긴 제목, 버튼 겹침, 콘텐츠 잘림을 확인한다. 낮은 창에서도 모달의 마지막 작업 버튼까지 스크롤할 수 있는지 확인한다.
- 변경한 기능에 맞춰 로딩, 빈 결과, 저장 중 중복 제출, 실패 후 재시도를 점검한다. 자동 테스트는 `bun run test`, 전체 빌드는 `bun run build`로 실행한다. 빌드는 기존 `dist`를 지우고 다시 생성한다.
