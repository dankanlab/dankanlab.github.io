# 항차 상황판

업체별 건마다 "내 차례"와 "답 기다림"을 한 화면에서 챙기는 판. 만든 곳: Dankan Lab

- 앱 주소: https://dankanlab.github.io/hangcha/
- 자료는 쓰는 사람의 브라우저와, 로그인한 구글 계정의 드라이브 숨은 앱 폴더(appDataFolder)의 `hangcha.json` 한 파일에만 저장돼. 이 저장소에는 자료가 없어. **고객사 이름이나 실제 자료를 코드·테스트에 넣지 말 것.**
- 문의: dankanlab@gmail.com

## 구조

- 배포되는 것 (`hangcha/`): `index.html`, `app.js`, `app.css`, `sw.js`, `manifest.webmanifest`, `privacy.html`, `terms.html`, `fonts/`, `icons/`
- 고치는 곳 (`hangcha/dev/src/`): `10-model.js`(자료 구조, 합치기, 단계·안건 규칙) `20-store.js`(이 기기 저장, 구글 로그인, 드라이브, 내보내기·가져오기) `30-core.js`(화면 뼈대, 누름 처리) `40-board.js`(전체 판, 오른쪽 건 상세) `50-work.js`(건 작업판) `60-dialogs.js`(건 추가, 업체 관리, 단계 고치기, 메일 붙이기) `90-main.js`(시작) `app.css` `index.html` `sw.js`
- 설정: `dev/config.json` (구글 OAuth 클라이언트 ID, 문의 메일, 빌드 번호)

## 고치고 올리기

```
cd hangcha/dev
node build.js 2        # 빌드 번호를 하나 올려서 묶음 (app.js, app.css, index.html, sw.js 가 한 칸 위에 생김)
npm install            # 처음 한 번 (테스트용, 없어도 빌드는 됨)
node test.js           # 가짜 구글 환경에서 검사. playwright 와 크롬이 따로 있어야 함
```

main 에 올리면 GitHub Pages 가 몇 분 안에 반영해. 이전 버전으로 되돌리려면 그 커밋을 `git revert` 해서 올리면 돼.

## 구글 설정 (한 번)

고정비 달력과 같은 구글 클라우드 프로젝트의 OAuth 클라이언트를 같이 써.
- 승인된 리디렉션 URI 에 `https://dankanlab.github.io/hangcha/` 추가
- Google Drive API 사용 설정
- 요청 범위: `drive.appdata`, `userinfo.email`

## 저장 방식

- 모든 줄(업체, 틀, 건, 안건, 기록)에 `id`, `u`(고친 시각), `del`(지움 표시)이 있어. 기기끼리는 줄마다 `u`가 큰 쪽이 이기게 합쳐.
- 드라이브 파일의 `appProperties.rev` 가 내가 아는 번호와 다르면 먼저 읽어서 합친 뒤 올려.
- 로그인 표는 약 1시간짜리라, 만료되면 화면이 잠깐 구글에 다녀와(prompt=none). 실패하면 띠로 알리고 이 기기 저장만 계속해.
