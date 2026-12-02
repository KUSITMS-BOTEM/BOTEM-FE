# 🎁 보탬 — 여럿이 조금씩 보태는 퍼스널 크라우드 펀딩 서비스

<div align="center">
  <img width="1920" alt="표지" src="https://github.com/user-attachments/assets/a7c585be-bb9d-4747-9feb-d06ef99f0dd6" />
</div>

<br>

## 🎁 프로젝트 소개

> 갖고 싶은 걸 등록하면, 친구들이 원하는 만큼 보태서 하나의 선물을 완성합니다.

보탬은 **퍼스널 크라우드 펀딩** 서비스입니다.  
기존 크라우드 펀딩이 프로젝트와 창작자를 후원한다면, 보탬은 **사람이 펀딩의 중심**입니다.  
선물하고 싶은 대상을 위해 여러 명이 함께 돈을 모아, 가격 부담 없이 그 사람이 정말 원하는 선물을 줄 수 있습니다.

<br>

### 왜 만들었나요?

| | 문제 | 내용 |
| :-: | --- | --- |
| 🤔 | **선물 고르기가 어렵습니다** | 받는 사람이 정말 원하는 물건인지 확신하기 어렵습니다. |
| 😵 | **공동 선물은 번거롭습니다** | 단톡방 개설, 총무 지정, 계좌이체, 금액 확인, 정산을 모두 수작업으로 합니다. |
| 💸 | **혼자 사기엔 부담스럽습니다** | 30만 원짜리 선물은 부담이지만, 1만 원은 누구나 낼 수 있습니다. |

<br>

### 어떻게 동작하나요?

| 1️⃣ 등록 | 2️⃣ 공유 | 3️⃣ 완성 |
| :-: | :-: | :-: |
| 받고 싶은 선물을<br>위시로 등록합니다 | 링크를 공유하면 친구들이<br>원하는 금액만큼 보탭니다 | 목표 금액이 모이면<br>원하던 선물이 완성됩니다 |

<br>

## 🛠 기술 스택

### 🖥 프론트엔드

| 구분 | 기술 | 선정 이유 |
| :-: | :-: | --- |
| 프레임워크 | ![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white) | App Router 기반 파일 라우팅과 서버 컴포넌트·SSR 지원 |
| 라이브러리 | ![React](https://img.shields.io/badge/React-61DAFB?style=for-the-badge&logo=react&logoColor=black) | 컴포넌트 기반의 효율적인 UI 개발 |
| 언어 | ![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white) | 안정적인 타입 기반 개발 |
| 스타일링 | ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white) | `cn()`과 조합해 빠르고 일관된 UI 스타일링 |
| 서버 상태 | ![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white) | 서버 상태 및 API 데이터 관리 |
| 전역 상태 | ![Zustand](https://img.shields.io/badge/Zustand-433E38?style=for-the-badge) | 간결한 전역 상태 관리 |
| API 통신 | ![ky](https://img.shields.io/badge/ky-3B3B3B?style=for-the-badge) | 가볍고 간결한 API 통신 관리 |

<br>

### 🧪 테스트 · 개발 환경

| 구분 | 기술 | 선정 이유 |
| :-: | :-: | --- |
| API 목킹 | ![MSW](https://img.shields.io/badge/MSW-FF6A33?style=for-the-badge) | API를 기다리지 않고 병렬 개발 |
| 단위 테스트 | ![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white) | 빠른 단위 테스트 |
| E2E 테스트 | ![Playwright](https://img.shields.io/badge/Playwright-2EAD33?style=for-the-badge&logo=playwright&logoColor=white) | 핵심 사용자 흐름 검증 |
| 컴포넌트 개발 | ![Storybook](https://img.shields.io/badge/Storybook-FF4785?style=for-the-badge&logo=storybook&logoColor=white) | 컴포넌트 단위 개발과 시각 테스트 |

<br>

### 🚀 CI/CD · 모니터링

| 구분 | 기술 | 선정 이유 |
| :-: | :-: | --- |
| 패키지 관리 | ![pnpm](https://img.shields.io/badge/pnpm-F69220?style=for-the-badge&logo=pnpm&logoColor=white) | 효율적인 패키지 및 의존성 관리 |
| 린트 | ![ESLint](https://img.shields.io/badge/ESLint-4B32C3?style=for-the-badge&logo=eslint&logoColor=white) | 코드 품질 및 오류 관리 |
| 포맷 | ![Prettier](https://img.shields.io/badge/Prettier-F7B93E?style=for-the-badge&logo=prettier&logoColor=black) | 일관된 코드 포맷 유지 |
| Git Hook | ![Husky](https://img.shields.io/badge/Husky-000000?style=for-the-badge) | Git Hook을 통한 코드 품질 자동화 |
| 배포 | ![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white) | 간편한 배포 및 CI/CD 환경 구성 |
| 모니터링 | ![Sentry](https://img.shields.io/badge/Sentry-362D59?style=for-the-badge&logo=sentry&logoColor=white) | 런타임 에러 추적과 Discord 알림 |
| 시각 테스트 | ![Chromatic](https://img.shields.io/badge/Chromatic-FC521F?style=for-the-badge&logo=chromatic&logoColor=white) | Storybook 기반 UI 시각 회귀 검증 |
| 성능 측정 | ![Lighthouse](https://img.shields.io/badge/Lighthouse-F44B21?style=for-the-badge&logo=lighthouse&logoColor=white) | CI에서 화면별 성능 지표 측정 |
| CI/CD | ![GitHub Actions](https://img.shields.io/badge/GitHub_Actions-2088FF?style=for-the-badge&logo=githubactions&logoColor=white) | 린트·테스트·E2E·성능 측정 자동화 |

<br>

## 🎬 주요 기능

### 시작하기: 가입 온보딩

| 0️⃣ 가입 온보딩 |
| :---: |
| <img width="240" alt="가입 온보딩" src="https://github.com/user-attachments/assets/b3194fba-8373-4d5a-88f1-2840919ebae2" /> |
| • 카카오 로그인으로 간편 가입<br>• 프로필(이름·생일)과 정산 계좌 등록 |

&nbsp;

### 핵심 루프: 등록 → 공유 → 보태기 → 달성

| 1️⃣ 위시 등록 | 2️⃣ 펀딩 개설 | 3️⃣ 친구가 보태기 |
| :---: | :---: | :---: |
| <img width="240" alt="2  위시 추가" src="https://github.com/user-attachments/assets/363da729-8dee-4e9c-aaf7-1cf8aadbe9aa" /> | <img width="240" alt="3  펀딩 개설" src="https://github.com/user-attachments/assets/24b5a16c-ba52-4e8d-ba15-7ef89121d55d" /> | <img width="240" alt="4  보태기" src="https://github.com/user-attachments/assets/68020460-95f6-46bf-a00f-74759d97e0a1" /> |
| • 직접 등록하거나 추천 상품에서 선택<br>• 갖고 싶은 선물을 위시로 저장 | • 펀딩을 열고 공유 링크 생성<br>• 카카오톡으로 친구에게 전달 | • 로그인 없이 링크로 바로 참여<br>• 금액 선택 + 응원 메시지 남기기 |

| 4️⃣ 펀딩 달성 | 5️⃣ 롤링페이퍼 | 6️⃣ 서프라이즈 펀딩 |
| :---: | :---: | :---: |
| <img width="240" alt="5  펀딩 달성" src="https://github.com/user-attachments/assets/7ef8d887-ff98-4082-ab36-a46e51a5a762" /> | <img width="240" alt="6  롤링페이퍼" src="https://github.com/user-attachments/assets/c7e5a732-f352-433a-820a-a9ad35b7fbfe" /> | <img width="240" alt="7  서프라이즈" src="https://github.com/user-attachments/assets/f49a97fe-e35c-4d14-aba2-44736675c34f" /> |
| • 달성 순간의 연출 | • 참여자들의 편지를 한곳에 모아보기 | • 친구의 위시를 보고 몰래 열기 |

&nbsp;

### 그 외 기능

| 👤 마이 메뉴 | 💰 입금 확인 | 🔍 선물 인증 |
| :---: | :---: | :---: |
| <img width="240" alt="마이메뉴" src="https://github.com/user-attachments/assets/1d772527-a272-453b-8580-a479512115fe" /> | <img width="240" alt="입금 확인" src="https://github.com/user-attachments/assets/6460a45d-e688-491d-b499-c97ab8bc4cbe" /> | <img width="240" alt="선물 인증하기" src="https://github.com/user-attachments/assets/3069b97e-9078-4590-b0ae-5de57820de2f" /> |
| 프로필·계좌 수정, 친구 목록 | 친구가 보탠 입금을 확인 | 선물 인증 |

<br>

## 📁 디렉토리 구조

```
src/
├── app/                              # Next.js App Router (라우트·레이아웃·메타데이터)
│   ├── page.tsx                      # 랜딩(로그인 전)
│   ├── auth/                         # 카카오 로그인 후 진입 단계
│   │   ├── callback/                 # OAuth 콜백 처리
│   │   ├── profile-check/            # 프로필 확인(온보딩)
│   │   └── payout-account/           # 정산 계좌 등록(온보딩)
│   ├── (afterLogin)/                 # 로그인 후 영역 (라우트 그룹)
│   │   ├── home/                     # 홈 (펀딩 카드 목록)
│   │   ├── wish/                     # 위시 목록·상세·등록
│   │   │   ├── [wishId]/             # 위시 상세
│   │   │   ├── recommended/          # 추천 상품
│   │   │   └── request/              # 상품 등록 요청
│   │   ├── friends/                  # 친구 목록·친구 위시
│   │   ├── funding/[fundingId]/      # 펀딩 상세
│   │   │   ├── change-gift/          # 선물 변경 (추천 상품·위시 선택)
│   │   │   ├── surprise-gift/        # 서프라이즈 선물
│   │   │   ├── result/               # 펀딩 결과 (펑 터뜨리기)
│   │   │   ├── reveal/               # 공개 연출
│   │   │   └── verify/               # 선물 인증
│   │   ├── surprised/[fundingId]/    # 서프라이즈 펀딩 (받는 사람 기준)
│   │   ├── rolling-paper/            # 롤링페이퍼 (편지지)
│   │   └── my/                       # 마이페이지
│   │       └── profile/              # 프로필 편집
│   ├── share/                        # 로그인 없이 접근하는 공유 링크
│   │   ├── [shareKey]/               # 친구 펀딩 참여 (선물 보태기·완료)
│   │   └── profile/[wishProfileKey]/ # 공유된 위시 프로필
│   ├── privacy/                      # 개인정보 처리방침
│   ├── api/                          # Route Handler (BFF)
│   │   ├── auth/                     # 카카오 로그인·로그아웃·토큰 재발급
│   │   ├── users/me/                 # 회원 탈퇴
│   │   └── sentry/webhook/           # Sentry 알림 → Discord 전달
│   └── layout.tsx / globals.css / error.tsx / global-error.tsx / not-found.tsx
├── widgets/                          # 도메인별 화면 단위 (컨테이너·뷰·시트 조합)
│   ├── auth/ friend/ funding/ home/ letter-paper/ payout-account/
│   └── product-request/ recommended-product/ rolling-paper/ user/ wish/
├── components/                       # 도메인 무관 재사용 UI (Button·BottomSheet·Dialog 등)
│   └── effects/                      # 연출·모션 (컨페티·선물 애니메이션 등)
├── hooks/                            # 공용 훅
│   ├── queries/                      # TanStack Query 조회 훅 (도메인별)
│   └── mutations/                    # TanStack Query 변경 훅 (도메인별)
├── apis/                             # API 호출 (ky 클라이언트 + 도메인별 Service·MSW 핸들러)
├── store/                            # Zustand 전역 클라이언트 상태
├── types/                            # 도메인별 API·도메인 타입
├── utils/                            # 순수 유틸 (도메인별 변환·포맷·검증)
├── constants/                        # 은행·색상·에러 메시지 등 상수
├── lib/                              # Provider·Query Client·Sentry 등 앱 설정
├── mocks/                            # MSW 설정과 목 데이터 (브라우저·서버)
├── styles/                           # 디자인 토큰 (tokens.json → tokens.css 빌드)
├── assets/                           # 아이콘(SVG)·이미지·폰트·로고
├── stories/                          # Storybook 스토리
├── __tests__/                        # 공용 테스트 헬퍼 (테스트는 대상 옆 __tests__/에 co-location)
├── proxy.ts                          # 로그인 여부에 따른 라우트 리다이렉트 (Next.js proxy)
└── instrumentation*.ts / sentry.*.config.ts   # Sentry·MSW 초기화

```

<br />

## 🏗️ 아키텍처

<!-- 아키텍처 이미지를 여기에 붙여넣기 -->
<p align="center">
  <img src="https://github.com/user-attachments/assets/b712d433-444a-4d4d-872f-86e4ce0a20dc" alt="보탬 서비스 아키텍처" width="3840" />
</p>
