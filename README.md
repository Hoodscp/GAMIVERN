# GAMIVERN

Next.js App Router와 React 기반 홈페이지입니다.

- Node.js 24 환경에서 npm ci 후 npm run dev로 개발 서버를 실행합니다.
- npm run build 후 npm start로 프로덕션 빌드를 확인합니다.
- app/page.jsx에 화면과 폼, app/copy.json에 언어별 문구, app/style.css에 스타일이 있습니다.
- 문의는 메일 앱을 열며 서버에 저장하지 않습니다.
- Chrome과 Playwright가 설치된 환경에서 서버 실행 후 node qa.cjs로 화면 검사를 실행합니다. 기본 주소는 http://127.0.0.1:3000이며 BASE_URL로 변경 가능합니다. 검사 시 preview.png와 languages.png를 갱신합니다.
