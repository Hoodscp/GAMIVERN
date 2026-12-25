'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Reports from './Report'
import {Access,request,useSession} from './Access'
import {projectKeys,testerKeys,policyVersion} from './fields'
import intake from './intake.json'
import copy from './copy.json'
import { icons } from './icons'

const languages = {en:'English',ko:'한국어',ja:'日本語','zh-CN':'简体中文','zh-TW':'繁體中文（台灣）',fr:'Français',de:'Deutsch'}
const email = 'gamivern@gmail.com'

function Brand(){
  return <Link className="brand" href="/"><span className="mark" aria-hidden="true"><img src="/img/logo.png" alt=""/><img src="/img/logo.png" alt=""/></span>GAMIVERN</Link>
}

function Picker({locale, select}){
  const [open,setOpen] = useState(false)
  const box = useRef(null)
  const trigger = useRef(null)
  useEffect(()=>{
    if(!open)return
    function outside(e){if(!box.current?.contains(e.target))setOpen(false)}
    document.addEventListener('pointerdown',outside)
    return ()=>document.removeEventListener('pointerdown',outside)
  },[open])
  function close(){
    setOpen(false)
    trigger.current.focus({preventScroll:true})
  }
  function keys(e){
    if(e.key==='Escape')return close()
    if(!['ArrowDown','ArrowUp'].includes(e.key))return
    e.preventDefault()
    setOpen(true)
    const items=[...box.current.querySelectorAll('.choices button')]
    const i=items.indexOf(e.target)
    const next=i<0?Object.keys(languages).indexOf(locale):(i+items.length+(e.key==='ArrowDown'?1:-1))%items.length
    requestAnimationFrame(()=>items[next].focus())
  }
  return <div className="picker" ref={box} onKeyDown={keys} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false)}}>
    <button className="lang" ref={trigger} aria-label={'Language · '+languages[locale]} aria-expanded={open} onClick={()=>setOpen(!open)}>
      <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.4"><circle cx="10" cy="10" r="8.5"/><ellipse cx="10" cy="10" rx="4" ry="8.5"/><path d="M2 10h16"/></svg>
      {locale.split('-').pop().toUpperCase()} <span>⌄</span>
    </button>
    <div className="choices" hidden={!open}>{Object.entries(languages).map(([code,name])=>
      <button key={code} lang={code} aria-pressed={locale===code} onClick={()=>{close();select(code)}}>{name}</button>
    )}</div>
  </div>
}

function Action({children,onClick,secondary=false}){
  return <button type="button" className={secondary?'btn':'btn primary'} onClick={onClick}>{children}</button>
}

function Label({children}){return <div className="label">{children}</div>}
function Title({text}){
  const [first,second]=text.split('<br>')
  return <h2>{first}{second&&<><br/>{second}</>}</h2>
}
function Section({id,tone='',wide=false,children}){
  return <section id={id} className={tone}><div className={wide?'wrap':'wrap split'}>{children}</div></section>
}
function Rows({items}){
  return <div>{items.map(([q,a],i)=><details key={i}><summary>{q}</summary><p>{a}</p></details>)}</div>
}

const domains=['gmail.com','naver.com','daum.net','hanmail.net','kakao.com','outlook.com','hotmail.com','icloud.com','yahoo.com','yahoo.co.jp']
const options={
  ko:['도메인','회사 / 직접 입력','유형 선택','게임','AI 서비스','모바일 앱','웹 서비스','소프트웨어','하드웨어 / 로봇','기타'],
  en:['Domain','Work / Custom','Select a type','Game','AI service','Mobile app','Web service','Software','Hardware / Robotics','Other'],
  ja:['ドメイン','会社 / 手入力','種類を選択','ゲーム','AIサービス','モバイルアプリ','ウェブサービス','ソフトウェア','ハードウェア / ロボット','その他'],
  'zh-CN':['域名','公司 / 自定义','选择类型','游戏','AI 服务','移动应用','网络服务','软件','硬件 / 机器人','其他'],
  'zh-TW':['網域','公司 / 自訂','選擇類型','遊戲','AI 服務','行動應用程式','網路服務','軟體','硬體 / 機器人','其他'],
  fr:['Domaine','Pro / Autre','Choisir un type','Jeu','Service IA','Application mobile','Service web','Logiciel','Matériel / Robotique','Autre'],
  de:['Domain','Firma / Eigene','Typ auswählen','Spiel','KI-Dienst','Mobile App','Webdienst','Software','Hardware / Robotik','Sonstiges']
}
function Address({name,labels}){
  const [user,setUser]=useState('')
  const [domain,setDomain]=useState(domains[0])
  const [custom,setCustom]=useState('')
  function change(value){
    const at=value.indexOf('@')
    if(at<0)return setUser(value.slice(0,64))
    const host=value.slice(at+1).trim().toLowerCase()
    setUser(value.slice(0,at).trim())
    setDomain(domains.includes(host)?host:'')
    setCustom(host)
  }
  return <div className="address" role="group" aria-label={name}>
    <label htmlFor="mail-user">{name}</label>
    <div className="mail-row">
      <input id="mail-user" required inputMode="email" autoComplete="email" spellCheck={false} autoCapitalize="none"
        pattern="(?=.{1,64}$)(?!\.)(?!.*\.\.)(?!.*\.$)[^@\s]+" maxLength={254} value={user} onChange={e=>change(e.target.value)}/>
      <span>@</span>
      <div className="select-wrap">
        <select aria-label={labels[0]} value={domain} onChange={e=>setDomain(e.target.value)}>
          {domains.map(host=><option key={host}>{host}</option>)}
          <option value="">{labels[1]}</option>
        </select>
      </div>
    </div>
    {!domain&&<input className="custom-domain" required aria-label={labels[1]} placeholder="company.com" autoCapitalize="none" spellCheck={false}
      pattern={String.raw`(?:[a-zA-Z0-9](?:[a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}`}
      maxLength={189} value={custom} onChange={e=>setCustom(e.target.value.trim().replace(/^@/,''))}/>}
    <input type="hidden" name={name} value={user+'@'+(domain||custom)}/>
  </div>
}

function ProductType({name,labels}){
  const [value,setValue]=useState('')
  const other=value===labels.at(-1)
  return <div className="product-type">
    <label htmlFor="product-type">{name}</label>
    <div className="select-wrap">
      <select id="product-type" required name={other?undefined:name} value={value} onChange={e=>setValue(e.target.value)}>
        <option value="" disabled>{labels[2]}</option>
        {labels.slice(3).map(item=><option key={item}>{item}</option>)}
      </select>
    </div>
    {other&&<input required name={name} aria-label={value} placeholder={value} maxLength={100} pattern=".*\S.*"/>}
  </div>
}

function Form({c,tester,locale,job}){
  const session=useSession()
  const t=intake[locale]
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [receipt,setReceipt]=useState('')
  const [disabled,setDisabled]=useState(null)
  useEffect(()=>{request().then(data=>setDisabled(!data.enabled)).catch(err=>setDisabled(err.message==='setup'))},[])
  if(receipt)return <p role="status">{t.success} <code>{receipt}</code></p>
  if(disabled===null&&tester)return <p aria-busy="true">…</p>
  if(disabled&&tester)return <><p>{t.setup}</p><a href={'mailto:'+email}>{email}</a></>
  if(tester&&!session)return <><p>{t.login}</p><Access session={session} t={t}/></>
  const labels=options[locale]
  const fields=tester?c.testerFields:c.projectFields
  async function submit(e){
    e.preventDefault()
    if(busy)return
    const values=new FormData(e.currentTarget)
    const keys=tester?testerKeys:projectKeys
    const details=Object.fromEntries(fields.map((field,i)=>[keys[i],values.get(field)]))
    const address=details.email
    if(disabled){
      const body=fields.map(name=>name+' — '+values.get(name)).join('\n')
      location.href='mailto:'+email+'?subject='+encodeURIComponent(c.project)+'&body='+encodeURIComponent(body)
      return
    }
    delete details.email
    setBusy(true);setError('')
    try{
      const result=await request('',{
        details,consent:values.get('consent'),website:values.get('website'),
        ...(tester?{kind:'application',adult:values.has('adult'),recruitment_id:job?.id??null}:{kind:'inquiry',email:address})
      },tester?session:null)
      setReceipt(result.id)
    }catch(err){setError(['closed','duplicate','setup','signin'].includes(err.message)?t[err.message]||t.login:t.error)}
    finally{setBusy(false)}
  }
  return <form onSubmit={submit}>

    {tester&&<strong>{job?.title||t.pool}</strong>}
    <p>{tester?c.invitation:c.warning}</p>
    {fields.map((name,i)=>tester&&i===1?<p key={name}>{session.user.email}</p>:!tester&&i===2?<Address key={name} name={name} labels={labels}/>:!tester&&i===4?<ProductType key={name} name={name} labels={labels}/>:<label key={name}>{name}{i===8?
      <textarea name={name} required rows={4} maxLength={500} onInput={e=>e.target.setCustomValidity(e.target.value.trim()?'':name)}/>:
      <input name={name} required maxLength={100} pattern=".*\S.*" type="text"/>}</label>)}
    {tester&&<label><input type="checkbox" required name="adult" value="✓"/> {c.adult}</label>}
    <a href="/privacy" target="_blank" rel="noopener">{t.privacy} ↗</a>
    <label><input type="checkbox" required name="consent" value={policyVersion}/> {t.consent}</label>
    <input aria-hidden="true" className="trap" name="website" tabIndex={-1} autoComplete="off"/>
    {disabled&&<p>{c.instructions}</p>}
    {error&&<p role="alert">{error}</p>}
    <div className="actions"><button type="submit" disabled={busy||disabled===null} className="btn primary">{busy?'…':disabled?c.draft:t.submit}</button><a href={'mailto:'+email}>{email}</a></div>
  </form>
}

function Panel({c,panel,setPanel,locale,preview}){
  const ref=useRef(null)
  useEffect(()=>{
    const el=ref.current
    if(panel){
      if(!el.open)el.showModal()
      el.scrollTop=0
      el.querySelector('button').focus()
    }
  },[panel])
  const tester=panel==='tester'||Boolean(panel?.id)
  return <dialog ref={ref} aria-labelledby="dialog-title" onClose={()=>{if(!preview)sessionStorage.removeItem("gv.apply");setPanel(null)}} onClick={e=>{
    const r=ref.current.getBoundingClientRect()
    if(e.target===ref.current&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))ref.current.close()
  }}>
    <button id="close" aria-label="Close" onClick={()=>ref.current.close()}>×</button>
    <Label>GAMIVERN</Label>
    <h2 id="dialog-title">{tester?c.application:c.project}</h2>
    {preview&&tester?<DemoApplication job={panel}/>:panel&&<Form job={panel} locale={locale} tester={tester} c={c}/>}
  </dialog>
}




function QuickActions({c,open}){
  const [visible,setVisible]=useState(false)
  useEffect(()=>{
    const update=()=>setVisible(window.scrollY>180)
    update()
    window.addEventListener('scroll',update,{passive:true})
    return ()=>window.removeEventListener('scroll',update)
  },[])
  return <aside className="quick">
    {visible&&<button aria-label={c.top} title={c.top} onClick={()=>{
      document.querySelector('.brand').focus({preventScroll:true})
      window.scrollTo({top:0})
    }}><svg viewBox="0 0 24 24"><path d="M5 4h14M12 21V8m-6 6 6-6 6 6"/></svg></button>}
    <button aria-label={c.project} title={c.project} onClick={open}><svg viewBox="0 0 24 24"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z M8 11h8m-4-4v8"/></svg></button>
  </aside>
}

function PageIntro({id,label,title,body,image,children}){
  return <section id={id} className="page-intro">
    <div className="wrap">
      <div>
        <Label>{label}</Label>
        <h1>{title.replace('<br>',' ')}</h1>
        {body&&<p>{body}</p>}
        {children}
      </div>
      <img className="page-art" src={'/'+image+'.svg'} width="600" height="480" alt=""/>
    </div>
  </section>
}

function Services({c}){
  return <>
    <PageIntro id="services" label={c.services} title={c.validation} body={c.lead} image="research"/>
    <Section id="scope" wide>
      <h2>{c.scope}</h2>
      {c.offerings.map(([name,description],i)=>
        <div className="service-row" key={name}>
          <h3>{name}</h3>
          <p>{description}</p>
          <div><strong>{c.output}</strong><p>{c.results[i]}</p></div>
        </div>
      )}
    </Section>
    <Section id="process" wide>
      <Title text={c.process}/>
      <ol className="phases">{c.phases.map((description,i)=>
        <li key={i}>
          <h3>{c.steps.slice(...[[0,3],[3,5],[5,7]][i]).join(' · ')}</h3>
          <p>{description}</p>
        </li>
      )}</ol>
    </Section>
  </>
}

function DemoApplication({job}){
  const [state,setState]=useState('')
  async function submit(){
    setState('loading')
    try{
      const {simulate}=await import('./admin/preview/store')
      setState(simulate(job?.id||null))
    }catch{setState('error')}
  }
  return <>
    <h3>{job?.title||'테스터 인재풀'}</h3>
    <p>미리보기에서는 ‘체험 테스터’라는 가상 지원자를 등록합니다. 실제 지원서나 알림은 발송되지 않습니다.</p>
    {state&&state!=='loading'?<p role="status">{{
      success:'가상 지원자가 등록되었습니다.',duplicate:'이미 가상 지원자가 등록된 공고 또는 인재풀입니다.',
      closed:'이미 마감된 공고입니다.',error:'브라우저 저장 공간을 확인하세요.'
    }[state]}</p>:<button className="btn primary" disabled={state==='loading'} onClick={submit}>가상 지원서 등록</button>}
    <div className="actions"><a href="/admin/preview#applications">관리자에서 지원자 확인 →</a></div>
  </>
}

function Testers({c,apply,locale,preview}){
  const t=intake[locale]
  const session=useSession()
  const [jobs,setJobs]=useState(null)
  const [failure,setFailure]=useState('')
  useEffect(()=>{
    if(preview){
      let active=true,unsubscribe,timer
      import('./admin/preview/store').then(({subscribe,publicJobs,read})=>{
        if(!active)return
        function sync(data){
          clearTimeout(timer)
          const list=publicJobs(data)
          setJobs(list)
          if(list.length)timer=setTimeout(()=>sync(read()),Math.min(2147483647,Math.max(1,Date.parse(list[0].deadline)-Date.now()+1)))
        }
        unsubscribe=subscribe(sync)
      }).catch(()=>setFailure('error'))
      return ()=>{active=false;unsubscribe?.();clearTimeout(timer)}
    }
    request().then(data=>{
      if(!data.enabled){setFailure("setup");return}
      setJobs(data.jobs)
      const id=sessionStorage.getItem('gv.apply')
      if(session&&id){
        sessionStorage.removeItem('gv.apply')
        const job=data.jobs.find(entry=>entry.id===id)
        if(job||id==='tester')apply(job||'tester')
        else setFailure('closed')
      }
    }).catch(err=>setFailure(err.message==='setup'?'setup':'error'))
  },[session?.user.id,preview])
  function choose(job){
    if(!preview&&!session)sessionStorage.setItem('gv.apply',job?.id||'tester')
    apply(job||'tester')
  }
  return <main className="testers">
    <PageIntro id="tester-intro" label={c.tester} title={c.headline} body={c.testIntro} image="session">
      <div className="actions"><Action onClick={()=>choose()}>{t.pool}</Action></div>
    </PageIntro>
    <section id="open-studies" className="open-studies"><div className="wrap">
      {preview&&<div className="study-demo"><strong>가상 공고 미리보기</strong><span>이 브라우저의 관리자 예시 데이터와 연동됩니다.</span><a href="/admin/preview#recruitments">공고 관리 →</a></div>}
      <h2>{t.jobs}</h2>
      {session&&<Access session={session} t={t}/>}
      {failure?<p>{t[failure]}</p>:!jobs?<p>…</p>:!jobs.length?<p>{t.empty}</p>:null}
      {jobs?.map(job=><article key={job.id}>
        <div className="job-body"><small>{job.category}</small>
        <h3>{job.title}</h3>
        <p>{job.description}</p>
        <dl>{[job.requirements,job.schedule,job.reward,job.recording].map((v,i)=><div key={i}><dt>{t.jobFields[i]}</dt><dd>{v}</dd></div>)}</dl></div>
        <div className="job-action"><span>{t.deadline}</span><time dateTime={job.deadline}>{new Date(job.deadline).toLocaleString(locale,{dateStyle:'medium',timeStyle:'short'})}</time>
        <Action onClick={()=>choose(job)}>{t.apply}</Action></div>
      </article>)}
    </div></section>
    <section><div className="wrap">
      {c.guide.map(([q,a])=><div className="guide" key={q}><h2>{q}</h2><p>{a}</p></div>)}
      <div className="actions"><Action onClick={()=>choose()}>{t.pool}</Action></div>
    </div></section>
  </main>
}

export default function Site({page='home',preview=false}){
  const [locale,setLocale]=useState(preview?'ko':'en')
  const [night,setNight]=useState(false)
  const [menu,setMenu]=useState(false)
  const [panel,setPanel]=useState(null)
  const menuButton=useRef(null)
  const anchor=useRef(null)
  const c=copy[locale]
  useEffect(()=>{
    try{
      const saved=localStorage.getItem('gv.locale')
      if(Object.hasOwn(languages,saved))setLocale(saved)
      setNight(localStorage.getItem('gv.theme')==='night')
    }catch{}
  },[])
  useEffect(()=>{
    document.documentElement.lang=locale
    document.documentElement.classList.toggle('night',night)
    if(anchor.current){
      const {el,y}=anchor.current
      window.scrollBy({top:el.getBoundingClientRect().top-y,behavior:'instant'})
      anchor.current=null
    }
  },[locale,night])
  useEffect(()=>{
    if(!menu)return
    const close=e=>{if(!e.target.closest('nav,.menu'))setMenu(false)}
    const resize=()=>{if(innerWidth>1050)setMenu(false)}
    document.addEventListener('pointerdown',close)
    window.addEventListener('resize',resize)
    return ()=>{document.removeEventListener('pointerdown',close);window.removeEventListener('resize',resize)}
  },[menu])
  function save(key,value){try{localStorage.setItem('gv.'+key,value)}catch{}}
  function select(code){
    if(locale===code)return
    const el=scrollY+innerHeight>=document.body.scrollHeight-2?document.querySelector('footer'):
      [...document.querySelectorAll('header,section')].reverse().find(item=>item.getBoundingClientRect().top<=0)
    if(el)anchor.current={el,y:el.getBoundingClientRect().top}
    setLocale(code)
    save('locale',code)
  }
  const project=<Action onClick={()=>setPanel('project')}>{c.project}</Action>
  const picker=<Picker locale={locale} select={select}/>
  const links=[['services',c.services],['sample-report',c.sample],['about',c.about],['testers',c.tester]].map(([slug,title])=>
    <Link key={slug} href={'/'+slug} aria-current={page===slug?'page':undefined}>{title}</Link>
  )
  const [first,last]=c.hero.replace(/<\/?em>/g,'').split('<br>')
  return <>
    <header id="top" onKeyDown={e=>{if(menu&&e.key==='Escape'){setMenu(false);menuButton.current.focus()}}} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setMenu(false)}}>
      <div className="wrap">
        <Brand/>
        <div className="tools">
          <button className="theme" aria-label="Dark mode" aria-pressed={night} onClick={()=>{setNight(!night);save('theme',night?'light':'night')}}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              {night ? <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="4.5"/>
                <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>
              </g> : <path fill="currentColor" d="M10 2a10 10 0 1 0 12 12A9 9 0 0 1 10 2Z"/>}
            </svg>
          </button>
          {picker}{project}
          <button className="menu" ref={menuButton} aria-label="Menu" aria-controls="navigation" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?'×':'☰'}</button>
        </div>
        <nav id="navigation" className={menu?'open':''} onClick={()=>setMenu(false)}>{links}</nav>
      </div>
    </header>
    {page==='home'&&<main>
      <div className="wrap hero"><div>
        <Label>{c.focus}</Label>
        <h1>{first}<br/><em>{last}</em></h1><p>{c.intro}</p>
        <div className="actions">{project}<Link className="btn" href="/sample-report">{c.view}</Link></div>
      </div>
      <Carousel locale={locale}/></div>

      <section className="sage"><div className="wrap overview">
        <Link href="/services"><strong>{c.services} ↗</strong><span>{c.offerings.slice(0,3).map(([name])=>name).join(' · ')}</span></Link>
        <Link href="/about"><strong>{c.about} ↗</strong><span>{c.mission.replace('<br>',' ')}</span></Link>
      </div></section>
    </main>}
    {page==='services'&&<main>
      <Services c={c}/>

      <Section id="sample" tone="sage"><Title text={c.evidence}/><div><p>{c.deliverables}</p><div className="actions"><Link className="btn" href="/sample-report">{c.view}</Link></div></div></Section>
      <Section id="faq"><div><Title text={c.questions}/></div><Rows items={c.faq}/></Section>

      <Section id="contact" tone="dark"><div><Title text={c.contact}/><p>{c.prompt}</p></div><div>{project}</div></Section>

    </main>}
    {page==='sample-report'&&<main>
      <Reports c={c} locale={locale} Intro={PageIntro}/>
      <Section id="contact" tone="dark"><div><Title text={c.contact}/><p>{c.prompt}</p></div><div>{project}</div></Section>

    </main>}
    {page==='about'&&<main>
      <PageIntro id="about" label={c.about} title={c.mission} body={c.studio} image="world"/>
      <Section id="principle"><h2>{c.why}</h2><p>{c.principle}</p></Section>
      <Section id="teams" tone="sage" wide><Label>{c.exampleLabel}</Label><h2>{c.teams}</h2>
        <div className="list">{c.audiences.map((s,i)=><div key={i}><svg width="42" height="42" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="2"><path d={icons[i]} strokeLinecap="round" strokeLinejoin="round"/>{i===1&&<g fill="currentColor" stroke="none"><circle cx="25" cy="20" r="1.6"/><circle cx="30" cy="16" r="1.6"/></g>}</svg><h3>{s}</h3><p>{c.examples[i]}</p></div>)}</div>
      </Section>

      <Section id="growth" ><div><Title text={c.growth}/></div><div><p>{c.markets}</p><div className="actions"><Link className="btn" href="/services">{c.services} →</Link></div></div></Section>

      <Section id="contact" tone="dark"><div><Title text={c.contact}/><p>{c.prompt}</p></div><div>{project}</div></Section>

    </main>}
    {page==='testers'&&<Testers preview={preview} c={c} locale={locale} apply={setPanel}/>}
    <footer><div className="wrap"><Link href="/privacy">{intake[locale].privacy}</Link><span>© {new Date().getFullYear()} GAMIVERN</span><a href={'mailto:'+email}>{email}</a></div></footer>
    {!menu&&<QuickActions c={c} open={()=>setPanel('project')}/>}
    <Panel preview={preview} locale={locale} c={c} panel={panel} setPanel={setPanel}/>
  </>
}
const slides=['computer','session','findings']
function Carousel({locale}){
  const [index,setIndex]=useState(0)
  const [paused,setPaused]=useState(true)
  const [names,stop,start]={
    en:[['Product','User testing','Report'],'Pause','Play'],
    ko:[['제품','사용자 테스트','결과 보고서'],'일시정지','재생'],
    ja:[['製品','ユーザーテスト','報告書'],'一時停止','再生'],
    'zh-CN':[['产品','用户测试','报告'],'暂停','播放'],
    'zh-TW':[['產品','使用者測試','報告'],'暫停','播放'],
    de:[['Produkt','Nutzertest','Bericht'],'Pause','Start'],
    fr:[['Produit','Test utilisateur','Rapport'],'Pause','Lecture']
  }[locale]
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const change=()=>setPaused(media.matches)
    change()
    media.addEventListener('change',change)
    return ()=>media.removeEventListener('change',change)
  },[])
  useEffect(()=>{
    if(paused)return
    const timer=setInterval(()=>setIndex(i=>(i+1)%slides.length),3000)
    return ()=>clearInterval(timer)
  },[paused])
  return <div className="carousel">
    <figure>{slides.map((file,i)=><img key={file} src={'/'+file+'.svg'} alt={names[i]} aria-hidden={index!==i} width="600" height="480"/>)}</figure>
    <div className="controls">
      {slides.map((file,i)=><button key={file} aria-label={names[i]} title={names[i]} aria-pressed={i===index} onClick={()=>{setIndex(i);setPaused(true)}}/>)}
      <button aria-label={paused?start:stop} onClick={()=>setPaused(!paused)}><svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor"><path d={paused?'M4 2v12l10-6Z':'M3 2h4v12H3zm6 0h4v12H9z'}/></svg></button>
    </div>
  </div>
}





