# 기술 스택 및 아키텍처

| 영역 | 현재 | 목표 |
| --- | --- | --- |
| 앱 | Expo SDK 54, React Native 0.81, React 19, TypeScript | 기존 스택 유지, Android·iOS 우선, 향후 Web |
| 탐색 | `App.tsx`에서 React 상태로 탭·화면 전환 | Expo Router 전환은 범위, 기존 진입점, 마이그레이션 검토 후 적용 |
| 데이터 | 작업 브랜치의 AsyncStorage에 단일 반려동물·건강 기록·사진 저장 | Supabase PostgreSQL, SQL 마이그레이션, RLS |
| 인증 | 계정 인증 없음 | Supabase Auth 및 RLS 기반 사용자별 접근 |
| 사진 | Expo Image Picker, Node.js 로컬 이미지 편집 서버, OpenAI API | Supabase Storage 검토, 공개 배포 전 접근 제어와 요청 한도 검증 |
| 지도 | 지역·업종을 조합한 네이버 지도 외부 검색 | 자체 시설 목록·필터의 결과에서 전화와 외부 지도 연결 |
| 관리 | 관리자 도구 없음 | Next.js 또는 유지 비용이 낮은 경량 관리자 화면 |
| 협업·디자인 | Git/GitHub, VS Code, Codex | Figma 모형과 재사용 가능한 디자인 토큰 |

현행 앱 상세 상태는 [PROGRESS.md](PROGRESS.md)를 기준으로 확인한다. P0는 앱에서 Supabase Auth로 세션을 열고, RLS가 사용자별 데이터 접근을 제한하며, 검증된 시설을 분류·지역으로 조회하는 구성을 목표로 한다. 스키마는 [DATABASE.md](DATABASE.md) 초안을 따른다.

Android APK는 EAS의 `preview` 설정을 작업 브랜치에 두었다. 웹 빌드는 개발 확인용으로 사용한다. 비용이 낮은 옵션부터 검토하며 프로젝트 생성·유료 서비스 도입·구조 변경은 확정 후 진행한다.
