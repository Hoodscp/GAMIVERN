# GAMIVERN

Next.js App Router와 React 기반 홈페이지입니다.

- Node.js 24 환경에서 npm ci 후 npm run dev로 개발 서버를 실행합니다.
- npm run build 후 npm start로 프로덕션 빌드를 확인합니다.
- app/Site.jsx에 화면과 폼, app/copy.json에 언어별 문구, app/style.css에 스타일이 있습니다.
- [운영 설정](SETUP.md) 후 온라인 접수를 활성화하면 문의와 지원서를 Supabase에 저장합니다. 설정 전에는 프로젝트 문의만 이메일 초안으로 열립니다.
- Chrome과 Playwright가 설치된 환경에서 서버 실행 후 node qa.cjs로 화면 검사를 실행합니다. 기본 주소는 http://127.0.0.1:3000이며 BASE_URL로 변경 가능합니다. 검사 시 preview.png와 languages.png를 갱신합니다.

## 로컬 모집 미리보기

Supabase를 설정하기 전 localhost 또는 127.0.0.1에서 /admin/preview를 열고 **모집 화면 보기**를 누릅니다. 같은 브라우저와 동일한 호스트 및 포트에서 /testers?preview=1#open-studies 와 관리자 화면이 localStorage로 동기화됩니다. 초안·마감·기한이 지난 항목은 표시하지 않습니다. 예시 데이터 초기화로 변경을 되돌립니다. 실제 개인정보를 입력하지 마세요. 일반 /testers와 운영 DB에는 반영되지 않습니다.
