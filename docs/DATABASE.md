# 데이터베이스 설계

Supabase PostgreSQL 기반의 설계 초안이다. 현재 앱에는 DB·마이그레이션이 없으며 기기에 저장한 기존 기록의 이전 방식은 미정이다.

## P0 스키마 후보

| 테이블 | 데이터와 접근 경계 |
| --- | --- |
| `profiles` | Supabase Auth 사용자와 연결. 공개 표시 정보와 비공개 정보의 접근 범위를 분리한다. |
| `roles`, `user_roles` | 관리자 등 서비스 역할. 권한 부여·회수는 승인된 관리자만 수행하며 회원은 자기 역할을 변경할 수 없다. |
| `animals`, `pets`, `pet_owners` | 공통 동물 UUID와 개인 프로필·소유권. 소유권이 확인된 사용자만 조회·수정한다. |
| `facilities`, `facility_categories` | 업종·지역·주소·연락처·공개 상태. 공개 승인된 시설만 사용자에게 노출하고 검증된 관리자만 등록·수정한다. |
| `facility_favorites` | 회원과 시설의 즐겨찾기 연결. 본인만 조회·수정하며 회원·시설 조합을 고유하게 유지한다. |

- UUID 식별자, 외래키, 고유·필수·값 제약과 `created_at`, `updated_at`을 정의한다.
- 검색 조건과 FK에 필요한 인덱스를 둔다. 시설의 지역·업종·공개 상태를 조회 패턴에 맞춰 검토한다.
- 마이그레이션 파일과 RLS 정책은 함께 검토한다. 공개·비공개 데이터 경계를 정하고, 기본 거부 및 최소 권한을 적용한다. 비회원·본인·타인·관리자 접근을 테스트한다.
- 개인 반려동물과 보호소 동물은 공통 `animals` UUID를 참조할 수 있다. 입양 후에는 보호소 확인과 이용자 동의를 받은 범위만 연결한다.
- 개인정보는 필요한 필드만 수집한다. Storage를 도입할 때 사진 권한, 소유권, 보존 범위를 정의하고 서버 전용 키를 클라이언트에 노출하지 않는다.

## 후속 영역 후보

| 영역 | 장기 테이블 후보 |
| --- | --- |
| 반려동물 | `pet_photos`, `pet_health_records`, `pet_grooming_records` |
| 시설·사업자 | `facility_photos`, `facility_reviews`, `business_profiles`, `business_members`, `partnership_requests` |
| 커뮤니티 | `posts`, `comments`, `likes`, `reports`, `blocked_users` |
| 보호소·봉사 | `shelters`, `shelter_members`, `shelter_animals`, `adoption_inquiries`, `volunteer_posts`, `volunteer_applications`, `grooming_requests`, `grooming_assignments`, `grooming_records` |
| 운영·수익화 | `notifications`, `analytics_events`, `advertisements`, `subscriptions`, `audit_logs` |

후속 스키마는 해당 MVP 범위가 시작될 때 추가한다.
