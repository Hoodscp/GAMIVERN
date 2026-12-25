'use client'
import {useState,useEffect,useRef} from 'react'
import {Access,useSession,request,ready} from '../Access'
import {jobs,inquiryStates,applicationStates,postingStates} from '../fields'
import './desk.css'
import intake from '../intake.json'

const menus={inquiries:'프로젝트 문의',recruitments:'모집 공고',applications:'테스터 관리'}
const states={inquiries:inquiryStates,recruitments:postingStates,applications:applicationStates}
const names={team:'팀',contact:'담당자',product:'제품',type:'유형',stage:'단계',market:'시장',language:'연락 언어',question:'질문',nickname:'닉네임',country:'국가',languages:'언어',interests:'분야',devices:'기기',availability:'가능 시간'}
const prompts=['공고 제목','제품 유형','테스트 목적 및 내용','지원 조건과 기기','일정·소요 시간·인원','보상 및 지급 조건','녹화 및 비밀유지 조건','모집 마감 (내 컴퓨터 시간)']
const date=value=>new Date(value).toLocaleDateString('ko-KR')
function localTime(value){
  if(!value)return ''
  const d=new Date(value)
  return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function title(row){return row.title||row.details.product||row.details.nickname}
function status(row){return row.status==='open'&&Date.parse(row.deadline)<=Date.now()?'closed':row.status}
function Options({kind}){
  return Object.entries(states[kind]).map(([key,v])=><option key={key} value={key}>{v}</option>)
}
function Editor({kind,row,data,save,create,busy}){
  const posting=kind==='recruitments'
  function submit(e){
    e.preventDefault()
    const fields=Object.fromEntries(new FormData(e.currentTarget))
    if(posting){
      fields.deadline=new Date(fields.deadline).toISOString()
      fields.inquiry_id=fields.inquiry_id||null
      if(!data.preview&&fields.status==='open'&&(!confirm('고객이 공개에 동의한 내용인지, 기밀 정보가 없는지 확인하셨나요?')))return
    }else if(kind==='inquiries')fields.follow_up=fields.follow_up||null
    save({kind,id:row.id,...fields})
  }
  return <form onSubmit={submit}>
    <h2 id="editor-heading">{row.id?title(row):'새 공고'}</h2>
    {posting?<><p>연결한 문의는 내부용입니다. 나머지 항목에는 공개 가능한 내용만 작성하세요.</p>
      <label>연결할 문의<select name="inquiry_id" defaultValue={row.inquiry_id||''}>
        <option value="">연결 없음</option>
        {data.inquiries.map(q=><option key={q.id} value={q.id}>{q.details.team} · {title(q)} · {date(q.created_at)}</option>)}
      </select></label>
      {jobs.map((key,i)=><label key={key}>{prompts[i]}
        {key==='deadline'?<input type="datetime-local" name={key} defaultValue={localTime(row[key])} required/>:
          <textarea rows={i<2?1:3} name={key} defaultValue={row[key]} required maxLength={1500}/>}
      </label>)}
    </>:<>
      {data.preview?<span>{row.email}</span>:<a href={'mailto:'+row.email}>{row.email} ↗</a>}
      <p>{date(row.created_at)} · {row.notified?'알림 발송 요청 성공':'알림 미발송'} · 동의 {row.consent_version}</p>
      {kind==='applications'&&<strong>{data.recruitments.find(j=>j.id===row.recruitment_id)?.title||'인재풀'}</strong>}
      <dl>{Object.entries(row.details).map(([k,v])=><div key={k}><dt>{names[k]}</dt><dd>{v}</dd></div>)}</dl>
      {kind==='inquiries'&&<label>다음 연락일<input type="date" name="follow_up" defaultValue={row.follow_up}/></label>}
      <label>내부 메모<textarea name="notes" rows="4" defaultValue={row.notes} maxLength={5000}/></label>
    </>}
    <label>상태<select name="status" defaultValue={status(row)||'draft'}><Options kind={kind}/></select></label>
    <div className="actions"><button disabled={busy} className="btn primary">저장</button>
    {kind==='inquiries'&&<button type="button" className="btn" onClick={()=>create(row.id)}>모집 공고 작성</button>}</div>
  </form>
}
export default function Desk({showPreview}){
  const session=useSession()
  const [data,setData]=useState(null)
  const [msg,setMsg]=useState('')
  useEffect(()=>{
    let active=true
    setData(null);setMsg('')
    if(session)request('?view=admin',null,session).then(result=>{
      if(active)setData({...result,token:session.access_token})
    }).catch(err=>{if(active)setMsg(err.message==='forbidden'?'관리자 승인이 필요합니다. 승인된 Google 계정으로 로그인하세요.':'운영 설정과 DB 연결을 확인하세요.')})
    return ()=>{active=false}
  },[session?.access_token])
  async function persist(payload){
    const {id}=await request('',payload,session)
    const result=await request('?view=admin',null,session)
    setData({...result,token:session.access_token})
    return result[payload.kind].find(r=>r.id===id)
  }
  const access=<Access admin session={session} t={intake.ko}/>
  if(!session||data?.token!==session.access_token)return <main lang="ko" className="desk login">
    <a href="/" className="brand">GAMIVERN</a><h1>운영자 로그인</h1>
    <p>승인된 Google 계정만 접근할 수 있습니다.</p>
    {ready?access:<p>Supabase 연결 전입니다. 관리자 설정을 완료하세요.</p>}
    {showPreview&&<a className="btn primary preview-link" href="/admin/preview">가상 데이터로 둘러보기 →</a>}
    <p role="status">{msg||(session?'권한 확인 중…':'')}</p></main>
  return <Workspace data={data} access={access} persist={persist} revoke={()=>{setData(null);setMsg('관리자 권한을 다시 확인하세요.')}}/>
}


const sections={dashboard:'대시보드',...menus}
const paths={
  dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  inquiries:'M3 5h18v14H3zM3 6l9 7 9-7',
  recruitments:'M3 9h5l12-5v16L8 15H3zM8 9v6m-3 0 2 6h4l-2-6',
  applications:'M12 21v-2a5 5 0 0 0-5-5 5 5 0 0 0-5 5v2M11 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M15 4a4 4 0 0 1 0 7m1 4q6 0 6 6',
  arrow:'M5 12h14m-6-6 6 6-6 6',
  site:'M14 3h7v7m0-7L10 14M10 5H4v15h15v-6',
  calendar:'M3 5h18v16H3zM7 3v5m10-5v5M3 11h18',
  plus:'M12 5v14M5 12h14',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  close:'M5 5l14 14M19 5 5 19',
  menu:'M3 6h18M3 12h18M3 18h18'
}
function Icon({name}){
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>
}
function Badge({kind,row}){
  const value=status(row)
  return <span className={'flag flag-'+value}>{states[kind][value]}</span>
}
const shortDate=value=>localTime(value).slice(5,10).replace('-','.')
const activeInquiry=r=>!['lost','done','archive'].includes(r.status)
function Dashboard({data,go,open,counts}){
  const today=localTime(Date.now()).slice(0,10)
  const tasks=[
    ...data.inquiries.filter(r=>r.follow_up&&activeInquiry(r)).map(row=>({row,kind:'inquiries',when:row.follow_up,task:'후속 연락'})),
    ...data.recruitments.filter(r=>status(r)==='open').map(row=>({row,kind:'recruitments',when:localTime(row.deadline).slice(0,10),task:'모집 마감'}))
  ].sort((a,b)=>a.when.localeCompare(b.when))
  const ongoing=data.recruitments.filter(row=>status(row)==='open')
  return <>
    <div className="metrics">
      {Object.keys(menus).map((kind,i)=><button key={kind} onClick={()=>go(kind,{filter:i===1?'open':'new'})}>
        <span className="metric-icon"><Icon name={kind}/></span>
        <span>{['신규 프로젝트 문의','모집 중인 공고','미검토 지원서'][i]}</span>
        <strong>{counts[kind]}</strong>
        <span>전체 {data[kind].length}건</span>
        <Icon name="arrow"/>
      </button>)}
    </div>
    <div className="overview-grid">
      <div className="panel">
        <div className="panel-title"><h2>최근 프로젝트 문의</h2><button onClick={()=>go('inquiries')}>전체 보기 <Icon name="arrow"/></button></div>
        <div className="recent">
          {data.inquiries.slice(0,5).map(row=><button key={row.id} onClick={()=>open('inquiries',row)}>
            <span><b>{title(row)}</b><span>{row.details.team} · {row.details.type}</span></span>
            <Badge kind="inquiries" row={row}/><time>{shortDate(row.created_at)}</time>
          </button>)}
          {!data.inquiries.length&&<p>접수된 문의가 없습니다.</p>}
        </div>
      </div>
      <div className="panel">
        <div className="panel-title"><h2>다가오는 일정</h2><Icon name="calendar"/></div>
        <div className="upcoming">{tasks.slice(0,5).map(({row,when,task,kind})=>
          <button key={kind+row.id} onClick={()=>open(kind,row)}>
            <time>{when.slice(5).replace('-','.')}</time>
            <span><span>{task}{when<=today&&(when===today?' · 오늘':' · 지연')}</span><b>{title(row)}</b></span>
          </button>)}
          {!tasks.length&&<p>예정된 연락이나 모집 마감이 없습니다.</p>}
        </div>
      </div>
    </div>
    <div className="panel">
      <div className="panel-title"><h2>공고별 지원 현황</h2><button onClick={()=>go('recruitments')}>공고 관리 <Icon name="arrow"/></button></div>
      {ongoing.map(row=>{
        const entries=data.applications.filter(r=>r.recruitment_id===row.id)
        const pending=entries.filter(r=>r.status==='new').length
        const selected=entries.filter(r=>r.status==='selected').length
        return <button key={row.id} className="pipeline" onClick={()=>go('applications',{job:row.id})}>
          <b>{row.title}</b><span>지원 {entries.length}건</span>
          <span className="track" aria-hidden="true"><i style={{width:(entries.length?100*selected/entries.length:0)+'%'}}/></span>
          <span>선정 {selected}명</span><span>미검토 {pending}건</span><Icon name="arrow"/>
        </button>
      })}
      {!ongoing.length&&<p>모집 중인 공고가 없습니다.</p>}
    </div>
  </>
}

const columns={
  inquiries:['제품명','팀 / 담당자','제품 유형','접수일','상태'],
  recruitments:['공고 제목','제품 유형','지원 건수','마감일','상태'],
  applications:['지원자','지원 공고','보유 기기','지원일','상태']
}
function RecordList({kind,data,open,initial}){
  const [filter,setFilter]=useState(initial.filter||'')
  const [job,setJob]=useState(initial.job||'')
  const [query,setQuery]=useState('')
  const [page,setPage]=useState(0)
  const jobName=id=>data.recruitments.find(r=>r.id===id)?.title||'인재풀'
  const rows=data[kind].filter(row=>(!filter||status(row)===filter)&&(!job||(row.recruitment_id||'pool')===job)
    &&(JSON.stringify(row)+(kind==='applications'?jobName(row.recruitment_id):'')).toLowerCase().includes(query.trim().toLowerCase()))
  const last=Math.max(0,Math.ceil(rows.length/10)-1)
  const current=Math.min(page,last)
  function cells(r){
    if(kind==='inquiries')return [r.details.team+' · '+r.details.contact,r.details.type,date(r.created_at)]
    if(kind==='applications')return [jobName(r.recruitment_id),r.details.devices,date(r.created_at)]
    return [r.category,data.applications.filter(a=>a.recruitment_id===r.id).length+'건',date(r.deadline)]
  }
  return <div className="panel record-list">
    <div className="filters" onChange={()=>setPage(0)}>
      <div><Icon name="search"/><input type="search" aria-label="검색" placeholder={{inquiries:'제품명, 팀, 이메일 검색',recruitments:'제목, 제품 유형 검색',applications:'닉네임, 언어, 기기 검색'}[kind]} value={query} onChange={e=>setQuery(e.target.value)}/></div>
      <select aria-label="상태 필터" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">전체 상태</option><Options kind={kind}/></select>
      {kind==='applications'&&<select aria-label="공고 필터" value={job} onChange={e=>setJob(e.target.value)}><option value="">전체 공고 및 인재풀</option><option value="pool">인재풀</option>{data.recruitments.map(r=><option key={r.id} value={r.id}>{r.title}</option>)}</select>}
      <button onClick={()=>{setQuery('');setFilter('');setJob('');setPage(0)}}>필터 초기화</button>
    </div>
    <table><thead><tr>{columns[kind].map(label=><th key={label}>{label}</th>)}</tr></thead>
    <tbody>{rows.slice(current*10,current*10+10).map(r=><tr key={r.id} onClick={()=>open(kind,r)}>
      <td><button>{title(r)}</button></td>
      {cells(r).map((v,i)=><td key={i} data-label={columns[kind][i+1]}>{v}</td>)}
      <td><Badge kind={kind} row={r}/></td>
    </tr>)}</tbody></table>
    {!rows.length&&<p>해당 내역이 없습니다.</p>}
    <div className="pager"><span>총 {rows.length}건</span><button disabled={!current} onClick={()=>setPage(current-1)}>이전</button>{current+1} / {last+1}<button disabled={current>=last} onClick={()=>setPage(current+1)}>다음</button></div>
  </div>
}

function Drawer({editor,close,busy,save,data,create,msg}){
  const ref=useRef(null)
  useEffect(()=>{
    const el=ref.current
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog className="editor" ref={ref} aria-labelledby="editor-heading" onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <div className="panel-title"><b>{menus[editor.kind]}</b><button disabled={busy} aria-label="닫기" onClick={close}><Icon name="close"/></button></div>
    <Editor {...editor} data={data} busy={busy} save={save} create={create}/>
    <p role="status">{msg}</p>
  </dialog>
}
export function Workspace({data,access,persist,revoke}){
  const [section,setSection]=useState('dashboard')
  const [initial,setInitial]=useState({})
  const [editor,setEditor]=useState(null)
  const [msg,setMsg]=useState('')
  const [busy,setBusy]=useState(false)
  const [mobile,setMobile]=useState(false)
  useEffect(()=>{
    function sync(){
      const key=location.hash.slice(1)
      setSection(Object.hasOwn(sections,key)?key:'dashboard')
      setInitial({});setMobile(false);setEditor(null)
    }
    sync()
    window.addEventListener('popstate',sync)
    return ()=>window.removeEventListener('popstate',sync)
  },[])
  function go(kind,filters={}){
    if(section!==kind)history.pushState(null,'','#'+kind)
    setSection(kind);setInitial(filters);setMsg('');setEditor(null);setMobile(false)
    window.scrollTo({top:0,behavior:'instant'})
  }
  function open(kind,row){setEditor({kind,row});setMsg('')}
  async function save(payload){
    setBusy(true);setMsg('')
    try{
      await persist(payload)
    }catch(err){
      if(err.message==='forbidden')revoke?.()
      setMsg('저장 결과를 확인할 수 없습니다. 새로고침 후 다시 확인하세요.')
      return
    }finally{setBusy(false)}
    if(!payload.id)go('recruitments')
    setEditor(null)
    setMsg(data.preview?'미리보기에만 저장했습니다.':'저장 완료')
  }
  const counts=Object.fromEntries(Object.keys(menus).map(k=>[k,data[k].filter(row=>status(row)===(k==='recruitments'?'open':'new')).length]))
  return <main lang="ko" className="ops" onKeyDown={e=>{if(e.key==='Escape')setMobile(false)}}>
    {mobile&&<button className="rail-shade" aria-label="메뉴 닫기" onClick={()=>setMobile(false)}/>}
    <aside className={'rail'+(mobile?' expanded':'')}>
      <a href="/" className="ops-logo"><span className="mark"><img alt="" src="/img/logo.png"/></span>GAMIVERN</a>
      <span className="rail-label">운영 관리</span>
      <div id="ops-menu">{Object.entries(sections).map(([k,label])=>
        <a key={k} href={'#'+k} aria-current={k===section?'page':undefined} onClick={e=>{e.preventDefault();go(k)}}>
          <Icon name={k}/>{label}{counts[k]>0&&<span>{counts[k]}</span>}
        </a>)}</div>
      <a className="site-link" href="/" target="_blank" rel="noopener"><Icon name="site"/>홈페이지 열기</a>
    </aside>
    <div className="office">
      <div className="ops-bar">
        <button className="mobile-toggle" aria-label="운영 메뉴" aria-expanded={mobile} aria-controls="ops-menu" onClick={()=>setMobile(!mobile)}><Icon name="menu"/></button>
        <span className="crumb">관리자 &nbsp; / &nbsp; <b>{sections[section]}</b></span>
        {data.preview&&<strong>미리보기</strong>}
        {access}
      </div>
      <div className="work-area">
        <div className="work-title"><div><h1>{sections[section]}</h1>
          <p>{data.preview?'가상 데이터입니다. 변경은 이 브라우저에만 저장됩니다. 실제 개인정보를 입력하지 마세요.':data.enabled?date(Date.now()):'온라인 접수 비활성화'}</p>
        </div>
        {['dashboard','recruitments'].includes(section)&&<button className="btn primary" onClick={()=>open('recruitments',{})}><Icon name="plus"/>새 공고 작성</button>}</div>
        {!editor&&msg&&<div role="status">{msg}</div>}
        {section==='dashboard'?<Dashboard data={data} go={go} open={open} counts={counts}/>:<RecordList key={section+JSON.stringify(initial)} kind={section} data={data} open={open} initial={initial}/>}
      </div>
    </div>
    {editor&&<Drawer key={editor.kind} editor={editor} data={data} msg={msg} busy={busy} close={()=>{setEditor(null);setMsg('')}} save={save} create={inquiry_id=>open('recruitments',{inquiry_id})}/>}
  </main>
}

