# My Portfolio

개발 프로젝트와 직접 촬영한 사진을 소개하는 주니어 개발자 Jeong Jihun의 개인 포트폴리오 웹사이트입니다.

HTML, CSS, JavaScript를 활용하는 프론트엔드 수업 과제로 시작하며, 일본 취업용 포트폴리오로 발전시키는 것을 목표로 합니다.

## 현재 상태

프로젝트의 초기 폴더 구조와 문서 구성을 준비한 단계입니다. HTML, CSS, JavaScript 파일은 아직 빈 파일이며, 아래의 화면과 기능은 구현 계획입니다.

- GitHub 원격 저장소: 연결 예정
- Vercel 배포: 예정

## 제작 목적

- 개발자로서의 관심사와 작업물을 소개합니다.
- 프로젝트의 구현 과정과 문제 해결 경험을 기록합니다.
- 직접 촬영한 사진을 웹 갤러리로 정리합니다.
- 수업에서 학습한 HTML 문서 구조, CSS 스타일링, JavaScript 이벤트와 데이터 처리를 활용합니다.

## 사용 기술 및 범위

- HTML: 페이지 구조와 콘텐츠
- CSS: 공통 디자인과 페이지 배치
- JavaScript: 사용자 입력과 화면 상호작용
- Git / GitHub: 버전 관리와 코드 공개
- Vercel: 정적 사이트 배포 예정

백엔드 및 데이터베이스 연결 없이 브라우저에서 동작하는 정적 웹사이트로 제작합니다.

## 페이지 구성

| 페이지 | 파일 | 구현할 내용 |
| --- | --- | --- |
| Home | `index.html` | 자기소개 요약, 대표 프로젝트와 사진 |
| About | `about.html` | 개발 관점, 관심 기술, 학습 이력과 일본 취업 목표 |
| Projects | `projects.html` | 프로젝트별 제작 목적, 주요 기능, 구현 과정과 관련 링크 |
| Photography | `photography.html` | 직접 촬영한 사진과 촬영 정보 |
| Contact | `contact.html` | 연락처와 문의 작성 체험 |

메인 페이지와 서브 페이지 4개를 각각 별도의 HTML 문서로 구성합니다.

## 구현 계획

- [ ] 공통 내비게이션과 푸터
- [ ] 자기소개 및 프로젝트 소개 콘텐츠
- [ ] 사진 카테고리 분류, 검색 및 촬영일 정렬
- [ ] 사진 확대 보기
- [ ] 문의 폼 입력 검증, 글자 수 표시 및 미리보기
- [ ] 모바일 화면에 맞춘 반응형 디자인
- [ ] 일본어 자기소개
- [ ] Vercel 배포

문의 폼은 실제로 메시지를 전송하거나 서버에 저장하지 않는 프론트엔드 데모로 구현할 계획입니다. 실제 연락 수단은 별도의 이메일 및 외부 링크로 안내할 예정입니다.

## 폴더 구조

```text
my-portfolio-homepage/
├── .gitignore
├── LICENSE
├── README.md
├── index.html
├── about.html
├── projects.html
├── photography.html
├── contact.html
├── css/
│   └── style.css
├── js/
│   └── common.js
└── images/
    └── home.png
```

현재 존재하는 파일을 기준으로 작성한 구조입니다. 페이지별 기능이 구현되면 필요에 따라 JavaScript 파일을 추가합니다.

## 로컬 실행 방법

1. 프로젝트 폴더를 내려받아 압축을 해제하거나 저장소를 복제합니다.
2. 프로젝트 루트의 `index.html`을 웹 브라우저로 엽니다.
3. 화면과 기능을 구현한 뒤 페이지 이동, 이미지 경로, JavaScript 동작을 확인합니다.

현재는 HTML 파일이 비어 있으므로 브라우저에 콘텐츠가 표시되지 않습니다. 개발 중에는 VS Code의 Live Server 같은 로컬 정적 서버를 사용할 수도 있습니다.

## 구현 과정과 문제 해결

기능을 구현하면서 문제 상황, 원인, 해결 방법과 배운 점을 기록할 예정입니다.

## 이미지 제작 이력과 외부 자료

### 홈 아이콘

| 파일 | 용도 | 제작 방식 |
| --- | --- | --- |
| `images/home.png` | 홈으로 돌아가는 내비게이션 아이콘 | 2026-12-25, OpenAI 내장 이미지 생성 도구로 생성한 투명 배경 PNG |

기존의 출처 미확인 다운로드 이미지를 대신하여 생성한 아이콘입니다. 기존 이미지를 참조 이미지로 사용하지 않았습니다. 외부 아이콘 사이트에서 내려받은 파일이 아니므로 해당 사이트의 저작자 표기 문구는 적용되지 않습니다.

생성 요청은 Jeong Jihun이 하였으며, 아래 프롬프트로 AI가 이미지를 생성했습니다. 사람이 직접 그린 아이콘으로 표시하지 않습니다. 생성물 이용에는 [OpenAI 이용약관](https://openai.com/policies/terms-of-use/)과 적용 가능한 법률이 적용됩니다.

<details>
<summary>이미지 생성 프롬프트</summary>

```text
Create a single minimalist house-shaped Home navigation icon for a developer portfolio website: a centered front-facing house silhouette in solid charcoal black, simple pitched roof, one transparent doorway cutout, gently rounded corners, flat 2D geometry, clean bold edges legible at 24–50 pixels, square composition with even 15% padding, genuinely transparent background, no text, no brand marks, no border, no shadows, no gradients. Deliver only one icon, not a mockup or sheet.
```

</details>

### 외부 자료

외부에서 받은 자료는 이 프로젝트의 MIT 라이선스에 포함되지 않으며, 각 원저작자의 라이선스가 적용됩니다.

외부 자료를 추가하거나 교체할 때 다음 정보를 기록합니다.

- 파일명과 사용 위치
- 저작자 또는 배포자
- 원본 다운로드 페이지 URL
- 라이선스 이름 및 약관 URL
- 수정 여부와 라이선스에서 요구하는 출처 표기

라이선스에서 웹사이트 내 출처 표시를 요구하면 README 기록과 별도로 푸터 등 지정된 위치에도 표시합니다. 파일을 공개 저장소에 포함할 수 있는지도 해당 자료의 배포 조건에 따라 확인합니다.

## 라이선스

### 직접 작성한 코드

이 프로젝트에서 직접 작성한 HTML, CSS, JavaScript 코드와 프로젝트 문서는 [MIT 라이선스](./LICENSE)를 따릅니다. 재사용 시 해당 라이선스의 저작권 및 허가 고지를 유지해야 합니다.

### 직접 촬영한 사진

저장소와 웹사이트에 포함되는 Jeong Jihun의 직접 촬영 사진 및 해당 사진을 가공한 이미지에는 MIT 라이선스를 적용하지 않습니다. 해당 사진의 저작권은 Jeong Jihun에게 있으며, 별도로 허락한 경우나 법률상 허용되는 경우를 제외한 복제, 재배포 및 상업적 이용을 허용하지 않습니다.

사진 파일을 저장소에서 열람할 수 있다는 사실은 별도의 재사용 허가를 의미하지 않습니다.

### 외부 자료

외부에서 받은 아이콘, 이미지, 폰트 등은 각 저작권자의 라이선스를 따릅니다. 외부 자료에는 이 프로젝트의 MIT 라이선스가 적용되지 않습니다.

### AI 생성 이미지

`images/home.png`는 위에 제작 이력을 기록한 AI 생성 아이콘입니다. 직접 촬영한 사진이나 외부에서 내려받은 아이콘으로 분류하지 않습니다. 이 프로젝트의 코드용 MIT 라이선스는 해당 이미지에 자동 적용되지 않습니다.
