# 뭉냥

뭉냥은 반려동물 동반 시설과 애견미용 정보로 시작하는 한국어 반려생활 앱입니다. 초기 사업 지역은 서울이며, 공식 프로젝트 시작일은 2027년 1월 1일입니다.

## 현재 코드

`main`에는 Expo·React Native·TypeScript 기반 초기 앱이 있습니다. 반려동물 이름 등록·수정을 할 수 있으며 이름은 실행 중 메모리에 저장됩니다.

[앱 개발 브랜치](https://github.com/rlavhsy0901-creator/MungNyang/tree/codex/pet-app)에는 프로필 기기 저장, 홈 이동, 지도 검색, 건강 기록, 설정, AI 사진 편집 흐름과 갤럭시용 APK 설정이 있습니다. 상세 실행 방법과 AI 서버 설정은 해당 브랜치 README를 확인해 주세요.

## 실행

Node.js 20.19.4 이상과 npm을 준비하고 저장소 루트에서 실행합니다.

```sh
npm ci
npm run start
```

브라우저에서는 `npm run web`, 타입 검사에는 `npm run typecheck`를 사용합니다.

## 프로젝트 문서

| 문서 | 내용 |
| --- | --- |
| [AGENTS.md](AGENTS.md) | 작업 절차, 개발·보안·검증 지침 |
| [사업 계획](docs/BUSINESS_PLAN.md) | 초기 시장·고객·사업 가설 |
| [제품 명세](docs/PRODUCT_SPEC.md) | 사용자 유형, 목표 메뉴와 MVP |
| [2027년 로드맵](docs/ROADMAP_2027.md) | 월별 목표와 연말 KPI |
| [1월 실행 계획](docs/JANUARY_PLAN.md) | 주차별·일자별 업무 |
| [기술 스택](docs/TECH_STACK.md) | 현재 구현과 목표 아키텍처 |
| [데이터베이스](docs/DATABASE.md) | 스키마 후보와 접근 권한 원칙 |
| [수익화](docs/MONETIZATION.md) | 광고·제휴·커머스 검증 계획 |
| [진행 상황](docs/PROGRESS.md) | 구현 현황, 검증 결과, 다음 과제 |
| [의사결정](docs/DECISIONS.md) | 채택한 기준, 검증 가설, 결정 대기 사항 |
