export const metadata={title:'Privacy | GAMIVERN'}
export default function Privacy(){
  return <main className="desk privacy">
    <a className="brand" href="/">GAMIVERN</a>
    <h1>개인정보 처리방침</h1>
    <p>Privacy notice · intake-v1</p>
    <section lang="ko">
      <h2>어떤 정보를 사용하나요?</h2>
      <p>프로젝트 문의는 팀명, 담당자, 이메일, 제품명과 유형, 개발 단계, 대상 시장, 연락 언어와 질문을 검토 및 회신에 사용합니다. 비공개 빌드나 키는 입력하지 마세요.</p>
      <p>테스터는 로그인 식별자와 이메일, 닉네임, 성인 확인, 국가, 언어, 관심사, 기기, 가능 시간, 지원 공고와 동의 기록을 지원 검토와 초대에 사용합니다. Google 로그인을 선택하면 인증 서비스가 기본 프로필을 받을 수 있습니다. 신분증이나 계좌 정보를 보내지 마세요. 실제 녹화와 공유는 별도 동의를 받습니다.</p>
      <h2>보관과 삭제</h2>
      <p>문의 처리가 끝나거나 모집이 종료되면 해당 접수 자료를 삭제하고, 인재풀은 등록 철회 시 삭제합니다. 계정 삭제, 열람, 정정, 동의 철회는 아래 이메일로 요청하세요. 수집에 동의하지 않으면 온라인 접수를 진행할 수 없습니다.</p>
      <p>온라인 인증과 저장에는 Supabase, Google 로그인에는 Google, 알림 발송에는 설정된 경우 Resend를 사용합니다. 브라우저에 로그인 세션, 언어와 화면 설정을 저장합니다. 이메일 초안을 열어 직접 보낸 문의는 메일함에서 처리합니다.</p>
    </section>
    <section>
      <h2>What we collect</h2>
      <p>We use your team, contact details, product, stage, market, language and question to respond. For testers we use account ID, email, nickname, adult confirmation, country, languages, interests, devices, availability, application and consent records for screening and invitations. Google sign-in may share basic profile details. Recordings require separate permission.</p>
      <p>Intake records are removed when the inquiry or recruitment ends. Pool entries are removed on withdrawal. Consent is required to submit online. Email us for access, corrections, deletion or withdrawal.</p>
      <p>We use Supabase for authentication and storage, Google for optional sign-in and Resend for configured notifications. This browser stores session and display preferences. Email drafts you send are handled in our mailbox.</p>
    </section>
    <a href="mailto:gamivern@gmail.com">gamivern@gmail.com</a>
  </main>
}
