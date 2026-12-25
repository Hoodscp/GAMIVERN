function fixtures(){
  const today=new Date()
  const date=days=>new Date(today.getTime()+days*86400000).toISOString()
  const base=(id,status,days)=>({id,status,created_at:date(-days),notes:'',notified:true,consent_version:'미리보기',email:id+'@example.com'})
  const inquiries=[
    ['new','MemoLeaf','리프랩','김하늘','AI 앱','비공개 베타','한국 직장인이 회의록을 업로드하기 전에 어떤 정보가 필요한지 알고 싶습니다. 한국어 요약 결과와 개인정보 안내 문구를 함께 검토할 수 있을까요?'],
    ['new','Linkboard','포레스트 팀','최서준','소프트웨어','프로토타입','처음 가입한 팀 관리자가 권한을 설정하고 동료를 초대하는 과정에서 막히는 부분을 찾아주세요.'],
    ['review','PocketAir Mini','오브젝트랩','정윤','하드웨어','시제품','한국어 설명서만 읽고 센서 연결까지 완료할 수 있는지 확인하고 싶습니다.'],
    ['quoted','Orbit Post','오빗웍스','이유진','웹 서비스','정식 출시','국내 크리에이터 대상 가격 조사와 경쟁 서비스 비교 견적이 필요합니다.'],
    ['active','Puzzle Ferry','스튜디오 모래','한결','게임','데모','한국 스토어 페이지에서 2인 협력 방식이 전달되는지 조사하고 싶습니다.'],
    ['contract','Daylog','데이노트','박지우','모바일 앱','베타','모바일 일정 공유와 초대 기능 사용성 테스트를 의뢰합니다.'],
    ['done','Field Tag','필드키트','이지수','하드웨어','출시 준비','패키지의 QR 코드와 초기 설정 안내를 점검해주세요.']
  ].map(([state,product,team,contact,type,stage,question],i)=>({
    ...base('q'+i,state,i),details:{team,contact,product,type,stage,market:'한국',language:'한국어',question},
    follow_up:i===2?date(2).slice(0,10):null,notes:i===2?'테스트 기기 대여 수량 확인 후 일정 제안 예정.':''
  }))
  const recruitments=[
    [5,'open','일정 공유 앱 첫 사용 테스트','스마트폰에서 일정을 만들고 친구에게 초대장을 보내세요.','iOS 또는 Android 사용자','온라인 30분 · 8명','20,000원',9],
    [4,'open','협동 게임 데모 플레이','스토어를 둘러보고 데모를 설치한 뒤 첫인상을 알려주세요.','PC 협동 게임 경험자','온라인 60분 · 6명','35,000원',4],
    [2,'draft','실내 센서 설치 경험 조사','설명서에 따라 기기를 설치합니다.','서울 현장 참여 가능자','현장 45분 · 4명','40,000원',15],
    [6,'closed','스마트 태그 초기 설정','포장을 열고 태그를 등록합니다.','스마트폰 사용자','현장 40분 · 5명','30,000원',-5]
  ].map(([q,status,title,description,requirements,schedule,reward,days],i)=>({
    id:'job'+i,inquiry_id:inquiries[q].id,category:inquiries[q].details.type,created_at:date(-i-1),
    status,title,description,requirements,schedule,reward,recording:'화면 녹화 별도 동의 · 미공개 자료 외부 공유 금지',deadline:date(days)
  }))
  const applications=['하루','은하','여우','수풀','모카','라임','노을','민트','유자','하늘곰','바다','단풍'].map((nickname,i)=>{
    const job=[0,1,null,0,1,0,1,null,3,3,1,0][i]
    return {...base('tester'+i,['new','new','new','new','review','review','selected','review','selected','declined','selected','review'][i],i),
      recruitment_id:recruitments[job]?.id??null,adult:true,
      details:{nickname,country:'대한민국',languages:i%3?'한국어':'한국어, 영어',interests:recruitments[job]?.category||'AI 앱, 소프트웨어',
        devices:job===1?'Windows PC':i%2?'Android':'iPhone',availability:i%2?'평일 오후 7시 이후':'주말 오전'}}
  })
  return {inquiries,recruitments,applications,preview:true}
}


const key='gv.preview.workspace.v1'
const event='gv-preview-update'
function write(data){
  localStorage.setItem(key,JSON.stringify(data))
  window.dispatchEvent(new Event(event))
  return data
}

export function read(){
  const raw=localStorage.getItem(key)
  if(raw)return JSON.parse(raw)
  const data=fixtures()
  localStorage.setItem(key,JSON.stringify(data))
  return data
}

export function subscribe(listener){
  const update=e=>{
    if(e.type==='storage'&&e.key!==key)return
    listener(read())
  }
  window.addEventListener('storage',update)
  window.addEventListener(event,update)
  window.addEventListener('pageshow',update)
  update({type:'init'})
  return ()=>{
    window.removeEventListener('storage',update)
    window.removeEventListener(event,update)
    window.removeEventListener('pageshow',update)
  }
}

export function resetPreview(){write(fixtures())}

export function save({kind,id,...fields}){
  const data=read()
  const current=data[kind].find(x=>x.id===id)
  if(id&&!current)throw new Error('reset')
  const row=id?{...current,...fields}:{...fields,id:crypto.randomUUID(),created_at:new Date().toISOString()}
  write({...data,[kind]:id?data[kind].map(x=>x.id===id?row:x):[row,...data[kind]]})
  return row
}

function available(row){
  return row.status==='open'&&Date.parse(row.deadline)>Date.now()
}
export function publicJobs(data){
  return data.recruitments.filter(available).sort((a,b)=>Date.parse(a.deadline)-Date.parse(b.deadline))
    .map(({id,title,category,description,requirements,schedule,reward,recording,deadline})=>
      ({id,title,category,description,requirements,schedule,reward,recording,deadline}))
}

export function simulate(id){
  const data=read()
  if(id&&!data.recruitments.some(r=>r.id===id&&available(r)))return 'closed'
  if(data.applications.some(r=>r.recruitment_id===id&&r.simulated))return 'duplicate'
  save({kind:'applications',simulated:true,recruitment_id:id,email:'demo@example.com',
    status:'new',notified:false,consent_version:'미리보기',notes:'',
    details:{nickname:'체험 테스터',country:'대한민국',languages:'한국어, 영어',interests:'제품 테스트',devices:'Windows PC, Android',availability:'평일 저녁'}})
  return 'success'
}
