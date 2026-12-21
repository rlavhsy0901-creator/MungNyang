# 뭉냥

반려동물의 이름과 사진을 등록하고 홈에서 프로필을 확인하는 앱입니다. Expo SDK 54, React Native, TypeScript로 개발합니다.

## 앱 사용 흐름

1. **반려동물 등록**에서 이름과 종류(강아지·고양이·기타)를 입력합니다. 생일과 사진은 선택 사항입니다.
2. 사진을 추가하려면 **사진 선택 → AI 사진 만들기**를 누릅니다. 사진은 AI 변환을 요청할 때만 OpenAI로 전송됩니다.
3. 결과를 확인한 뒤 **프로필에 적용 → 저장**을 누릅니다. 사진을 추가하지 않은 경우 바로 **저장**할 수 있습니다.
4. 저장이 완료되면 홈으로 이동합니다. 홈에서 이름, 종류, 생일과 사진을 확인합니다. **지도**에서 장소를 선택하면 네이버 지도 검색으로 연결되고, **설정**에서 반려동물 프로필을 수정할 수 있습니다. **건강**에서는 예방접종·병원 방문 날짜, 병원명, 진단명 또는 접종명, 진료비, 진료·처방 메모를 등록하고 수정·삭제할 수 있습니다. 날짜순 기록과 입력된 의료비 합계를 확인하며, 기존 기록도 유지됩니다. 보호자 직접 입력 정보이며 병원 확인이나 클라우드 동기화는 제공하지 않습니다.

여러 반려동물을 추가하고 홈 또는 설정에서 선택할 수 있습니다. 품종, 성별, 체중(kg), 중성화 여부, 알레르기와 건강 특이사항도 선택 입력할 수 있습니다. 건강 기록은 선택한 반려동물별로 저장되며 앱을 다시 열면 마지막으로 선택한 반려동물이 복원됩니다. 기존 단일 프로필과 건강 기록은 유지합니다. 모든 정보는 현재 기기 또는 브라우저에만 저장되며, 삭제·백업·동기화 기능은 후속 개발 대상입니다.

## 실행

Node.js 20.19.4 이상과 npm이 필요합니다. 저장소 루트에서 실행하세요.

```sh
npm ci
npm run web -- --port 8081
```

브라우저에서 `http://localhost:8081`을 엽니다. 모바일에서 개발하려면 `npm run start`로 Expo 개발 서버를 실행합니다. AI 서버를 설정하기 전에도 사진 없이 프로필을 등록하고 홈으로 이동할 수 있습니다.

## 갤럭시 설치용 APK

Expo 계정에 로그인하고 APK 빌드를 시작합니다. 처음 실행할 때는 EAS가 프로젝트 연결과 Android 서명 키 설정을 안내합니다.

```sh
npm ci
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

빌드 완료 후 갤럭시에서 EAS 빌드 페이지의 APK 설치 링크를 엽니다. Android에 설치 권한 안내가 나오면 해당 앱을 통한 설치를 허용합니다. `preview` 프로필은 직접 설치할 APK를 만듭니다.

프로필과 건강 기록은 설치한 앱에서 기기에 저장됩니다. AI 사진 변환을 APK에서도 쓰려면 빌드 환경의 `EXPO_PUBLIC_PROFILE_PHOTO_ORIGIN`에 휴대폰이 접속할 수 있는 HTTPS 서버 주소를 지정해야 합니다.

## AI 사진 서버 설정

AI 사진 기능은 OpenAI 이미지 편집 API를 사용하므로 서버에 OpenAI API 키가 필요합니다.

1. 프로젝트 루트에 `.env.server.local`을 만들고 서버 설정을 입력합니다.

   ```dotenv
   OPENAI_API_KEY=여기에_실제_API_키
   PROFILE_PHOTO_WEB_ORIGIN=http://localhost:8081
   ```

2. 프로젝트 루트의 `.env.local`에 앱이 연결할 주소를 입력합니다.

   ```dotenv
   EXPO_PUBLIC_PROFILE_PHOTO_ORIGIN=http://127.0.0.1:3001
   ```

3. 터미널 하나에서 사진 서버를 실행하고, 다른 터미널에서 앱을 실행합니다.

   ```sh
   node --env-file=.env.server.local server/profile-photos.mjs
   ```

   ```sh
   npm run web -- --port 8081
   ```

기본 사진 서버는 `127.0.0.1:3001`에서 실행됩니다. 실제 휴대폰에서 테스트할 때는 `.env.server.local`의 `PROFILE_PHOTO_HOST`에 개발 컴퓨터의 LAN 주소를 지정하고, 앱의 API 주소도 해당 LAN 주소로 바꿉니다. 웹 개발 서버의 주소를 바꾸면 `PROFILE_PHOTO_WEB_ORIGIN`도 맞춰 주세요.

두 환경 설정 파일은 Git에서 제외됩니다. API 키는 서버 설정에만 두세요. 사진 서버는 로컬 개발용이며, 공개 배포 시 사용자 인증과 계정별 생성 한도가 필요합니다.

## 코드 위치

| 파일 | 역할 |
| --- | --- |
| [App.tsx](App.tsx) | 프로필 등록·수정, 기기 저장, 홈 화면 |
| [petProfiles.ts](petProfiles.ts) | 여러 반려동물의 개별 저장·선택·기존 데이터 호환 및 상세 항목 검증 |
| [healthRecords.ts](healthRecords.ts) | 진료기록 입력 검증·추가·수정·삭제·의료비 합계 |
| [profilePhoto.ts](profilePhoto.ts) | 사진 변환 요청과 응답 처리 |
| [server/profile-photos.mjs](server/profile-photos.mjs) | 사진 검증과 OpenAI 이미지 편집 API 호출 |

## 검사

```sh
npm run typecheck
# Node.js 24에서 실행하는 기록 및 프로필 로직 테스트
node --test tests/*.test.mjs
npx expo export --platform web
node --check server/profile-photos.mjs
```

브라우저에서 프로필 등록 후 홈 이동, 새로고침 후 복원, 사진 미리보기·적용·저장을 확인했습니다. 사진 변환 흐름은 이전 작업에서 모의 API 응답으로 검증했습니다. 2026-12-22에는 프로필·진료기록 로직 테스트 10개, TypeScript 검사, Expo web 및 Android 번들 export가 통과했습니다. 이번 변경의 화면 조작 및 실기기 검증은 브라우저 실행 환경 부재 등으로 미완료입니다.
