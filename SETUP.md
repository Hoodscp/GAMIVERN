# GAMIVERN 운영 시작 안내

연결 전에는 프로젝트 문의가 메일 앱에서 열립니다. 테스터 지원과 관리자 데이터는 사용할 수 없습니다. 실제 운영 전에는 별도 테스트 프로젝트와 가상 자료로 아래 절차를 확인하세요.

## 1. Supabase 준비

1. [Supabase](https://supabase.com/dashboard)에서 새 프로젝트를 만들고 데이터 저장 지역을 확인합니다. 기존 데이터를 가진 프로젝트라면 테이블명과 권한 충돌 여부를 검토하세요.
2. SQL Editor에서 [001_intake.sql](supabase/001_intake.sql) 전체를 한 번 실행합니다. PostgreSQL 15 이상과 Supabase Auth 스키마가 필요합니다. Data API에서 public 스키마가 사용 가능해야 합니다. private 스키마는 노출하지 않습니다.
3. 프로젝트 URL과 Settings → API Keys의 Publishable key, Secret key를 확인합니다. [키 구분](https://supabase.com/docs/guides/api/api-keys)
4. .env.example을 같은 폴더의 .env.local로 복사하고 아래 변수를 설정합니다. 실제 값은 채팅이나 Git에 올리지 마세요. 배포 시에는 호스팅 서비스의 환경 변수에도 넣어야 합니다.

| 변수 | 입력 내용 |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | https://프로젝트참조값.supabase.co |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | sb_publishable_로 시작하는 공개 키 |
| SUPABASE_SECRET_KEY | sb_secret_로 시작하는 서버 전용 키. RLS를 우회할 수 있으므로 클라이언트에 전달 금지 |
| RESEND_API_KEY | 관리 알림용 Resend API 키 |
| MAIL_FROM | 발신 도메인을 인증한 발신 주소 |
| ADMIN_NOTIFY_EMAIL | 운영 알림을 받을 담당자 주소 |
| INTAKE_ENABLED | 설정 중 false, 출시 점검 후 true |

## 2. Google 로그인

1. [Google Cloud](https://console.cloud.google.com/)의 Google Auth Platform에서 앱 이름과 지원 메일을 등록하고 외부 사용자 대상이면 External을 선택합니다. 테스트 상태에서는 관리자와 테스터의 Google 계정을 테스트 사용자로 추가합니다.
2. 웹 애플리케이션용 OAuth 클라이언트를 생성합니다. 승인된 리디렉션 URI에는 **Supabase Authentication → Providers → Google에서 표시하는 Callback URL**을 그대로 넣습니다. 보통 https://프로젝트참조값.supabase.co/auth/v1/callback 입니다. /admin 주소를 여기 넣지 마세요.
3. Google Client ID와 Client Secret을 Supabase Google 공급자 설정에 입력하고 저장합니다. 이메일과 기본 프로필만 사용하며 Gmail 읽기·발송 권한은 요청하지 않습니다. Google 비밀 키는 Next.js에 필요하지 않습니다.
4. Supabase Authentication → URL Configuration에서 Site URL을 서비스의 기본 주소로 지정합니다. 현재 로컬 주소는 http://127.0.0.1:3102 입니다. 운영 환경은 HTTPS 주소로 바꾸세요. Redirect URLs에는 아래 두 경로를 실제로 사용하는 각 호스트별로 정확히 등록합니다.

    - http://127.0.0.1:3102/admin
    - http://127.0.0.1:3102/testers
    - https://운영도메인/admin
    - https://운영도메인/testers

5. 테스터의 최초 로그인에 필요한 신규 가입은 허용합니다. 관리자 자격은 가입으로 부여되지 않습니다. OAuth 공급자는 Google만 켭니다. DB 검사는 Google 연결 계정과 OAuth 인증 기록을 조합하므로 다른 소셜 공급자를 추가하려면 인증 정책을 먼저 수정해야 합니다. 익명 로그인을 끕니다. 관리자의 Google 계정에 2단계 인증을 켜세요.

[Google 로그인 문서](https://supabase.com/docs/guides/auth/social-login/auth-google) · [리디렉션 설정](https://supabase.com/docs/guides/auth/redirect-urls)

## 3. 이메일 인증과 알림

- Supabase Auth에서 Email을 활성화하고 이메일 확인을 켭니다. Email Templates의 Magic Link 템플릿에 링크 대신 {{ .Token }} 코드를 넣으세요. 첫 가입 시 사용하는 Confirm signup 템플릿도 확인하세요. [OTP 설정](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- 외부 테스터에게 OTP를 보내려면 [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)를 구성합니다. 기본 메일 발송은 수신 대상과 빈도에 제한이 있습니다.
- 별도로 [Resend](https://resend.com/domains)에서 도메인을 인증하고 서버의 발송용 키와 발신 주소, 알림 수신 주소를 설정합니다. OTP용 SMTP와 관리자 알림용 API는 별도 설정입니다.
- 관리 알림에는 접수번호만 넣습니다. 발송 API가 성공을 반환하면 notified를 true로 변경합니다. 실제 수신 확인이나 자동 재시도는 없습니다. 실패 시 대시보드의 미발송 표시를 확인하세요. 신청자에게 선정 안내는 관리자가 직접 보냅니다.

## 4. 첫 관리자 등록

1. 환경 변수 입력 후 npm run build를 다시 실행하고 npm start -- -H 127.0.0.1 -p 3102 로 실행합니다. 기존 프로세스는 먼저 종료하세요. 개발 시 npm run dev -- -H 127.0.0.1 -p 3102 를 사용할 수 있습니다.
2. /admin에서 Google로 로그인합니다. 첫 로그인 시 승인 필요 안내가 정상입니다.
3. Supabase Authentication → Users에서 본인 계정의 이메일과 Google 연결을 확인하고 **User UID**를 복사합니다. SQL Editor에서 다음 예시의 UUID를 본인 값으로 바꿔 실행합니다.

~~~sql
insert into private.admin_users(user_id)
values ('본인-사용자-UUID') on conflict do nothing;
~~~

4. /admin을 새로고침합니다. 다른 일반 계정과 이메일 OTP 세션에서는 접근이 거절되는지 확인합니다. 권한을 회수할 때는 다음 문장으로 해당 계정만 제외하고 세션도 종료하세요.

~~~sql
delete from private.admin_users where user_id = '회수할-사용자-UUID';
~~~

이미 열린 화면에 조회된 정보는 남을 수 있으므로 공용 기기에서 사용하지 말고 작업 후 로그아웃하세요. [행 접근 정책](https://supabase.com/docs/guides/database/postgres/row-level-security)

## 5. 실제 접수 전 체크리스트

- [개인정보 안내 초안](app/privacy/page.jsx)에 실제 운영 주체, 보관 기간, 삭제 절차, 수탁자와 국외 처리 여부, 연락처를 검토해 반영합니다. 한국어와 영어로만 작성되어 있습니다. 변경 시 app/fields.js의 policyVersion도 올리세요. 동의한 버전의 원문을 보관하세요. 자료 삭제는 현재 운영자가 직접 처리해야 합니다.
- 운영 도메인의 HTTPS, 관리자 Google 2단계 인증, DB 백업과 복구, 호스팅 방화벽의 POST /api/desk 요청 빈도 제한을 확인합니다. 동일 메일의 1분 이내 재접수와 하루 내 동일 문의는 DB에서 거절합니다. 이메일을 바꾸는 대량 요청은 별도 제한이 필요합니다.
- 테스트 환경에서 INTAKE_ENABLED=true로 설정하고 재시작합니다. 가상 문의를 등록하고 /admin에서 접수번호와 알림 도착을 대조합니다. 원본 의뢰서를 공개하지 말고 합의한 공개용 정보만 모집 공고에 작성하세요.
- 초안은 보이지 않고 모집 중인 공고만 /testers에 표시되는지 확인합니다. 테스트 계정으로 공고 지원, 중복 거절, 인재풀 등록, 공고 마감, 지원자 선정을 확인합니다. 마감은 지원을 중단하지만 저장된 자료를 삭제하지 않습니다.
- 설정과 검수가 끝난 뒤 운영 환경에서도 INTAKE_ENABLED=true로 설정하고 재배포합니다. NEXT_PUBLIC 값이 변경되면 반드시 다시 빌드합니다. 서버 로그와 private.audit에는 접근 권한을 제한하세요.

## 로컬 확인

- node tests/policies.mjs — PGlite에서 Supabase 인증 스키마를 모사해 권한, 중복, 마감, 감사 기록 확인
- node tests/api.mjs — 외부 API를 모의 처리해 검증과 권한, 알림 장애 확인
- node qa.cjs — Chrome과 Playwright로 로컬 화면 확인. BASE_URL은 실행 서버 주소로 설정

이 검사는 실제 Google, Supabase, SMTP 및 Resend 연결 검사를 대체하지 않습니다.
