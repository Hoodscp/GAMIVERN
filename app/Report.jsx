import labels from './report.json'
import cases from './cases.json'
import { useState, useEffect } from 'react'

const slugs=['ai','game','software','hardware']
const metrics=[
  {counts:[16,14,11,9],reasons:[4,2,1]},
  {counts:[15,14,12,9],reasons:[3,2,1]},
  {counts:[12,11,8,7],reasons:[2,2,1]}
]

export default function Reports({locale,c,Intro}){
  const [index,setIndex]=useState(0)
  const group=cases[locale]
  const sample=group.cases[index-1]
  const t=labels[locale]
  useEffect(()=>{
    function sync(){setIndex(Math.max(0,slugs.indexOf(location.hash.slice(1))))}
    sync()
    window.addEventListener('hashchange',sync)
    return ()=>window.removeEventListener('hashchange',sync)
  },[])
  function choose(i){
    setIndex(i)
    history.replaceState(history.state,'','#'+slugs[i])
  }
  function keys(e){
    const i={ArrowRight:(index+1)%4,ArrowLeft:(index+3)%4,Home:0,End:3}[e.key]
    if(i===undefined)return
    e.preventDefault()
    choose(i)
    e.currentTarget.children[i].focus()
  }
  const content=sample?{
    ...c,before:sample.before,after:sample.after,
    report:[sample.brief,sample.method,sample.observation,sample.advice,sample.next].map((body,i)=>c.report[i].split('|')[0]+'|'+body)
  }:c
  const text=sample?{...t,headline:sample.headline,takeaway:null,starts:sample.steps[1],base:group.base,reasons:group.reasons,reasonBase:group.reasonBase}:t
  return <>
    <div className="report-tabs"><div className="wrap" role="tablist" aria-label={c.sample} onKeyDown={keys}>
      {group.tabs.map((name,i)=><button key={slugs[i]} role="tab" id={'tab-'+slugs[i]} aria-controls="case-panel" aria-selected={index===i} tabIndex={index===i?0:-1} onClick={()=>choose(i)}>{name}</button>)}
    </div></div>
    <div id="case-panel" role="tabpanel" aria-labelledby={'tab-'+slugs[index]} tabIndex={0}>
      <Intro id="report-intro" label={c.sampleNote+' · '+group.tabs[index]} title={sample?.title??c.study} image={'report-'+slugs[index]}/>
      <Report locale={locale} c={content} t={text} sample={sample} numbers={metrics[index-1]}/>
    </div>
  </>
}


function Bars({rows,total,unit}) {
  return <ul className="stage-bars">
    {rows.map(([name,count])=><li key={name}>
      <span>{name}</span>
      <div aria-hidden="true"><i style={{width:count/total*100+'%'}}/></div>
      <b>{count}{unit}</b>
    </li>)}
  </ul>
}

function Report({locale,c,t,sample,numbers}){
  const [brief,method,observation,recommendation,next]=c.report.map(line=>line.split('|'))
  const stages=sample?sample.steps.map((name,i)=>[name,numbers.counts[i]]):[[t.landing,12],[t.starts,10],[t.upload,4],[t.summary,4]]
  const actions=sample?sample.actions.map(([name,action,metric],i)=>[name,numbers.reasons[i],action,metric]):[
    [t.quality,3,t.preview,t.previewMetric],
    [t.retention,2,t.policy,t.policyMetric],
    [t.recording,1,t.audio,t.audioMetric]
  ]
  const total=stages[0][1]
  const completed=stages.at(-1)[1]
  const stopped=actions.reduce((sum,row)=>sum+row[1],0)
  const percentage=value=>new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1}).format(value)
  const headers=[t.rank,t.evidence,t.action,t.metric]
  return <article className="wrap study">
    <div className="study-tools">
      <strong>{t.notice}</strong>
      <button className="btn" onClick={()=>window.print()}>
        <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8"><path d="M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v8H6zM17 11h2"/></svg>
        {t.print}
      </button>
    </div>
    <section>
      <h2>{t.finding}</h2>
      <h3>{t.headline}</h3>{t.takeaway&&<p>{t.takeaway}</p>}
      <dl>{[[t.people,total+t.unit],[t.starts,stages[1][1]+t.unit],[t.rate,percentage(completed/total)]].map(([name,value])=>
        <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
      <div className="study-pair">{[brief,method].map(([title,text])=><div key={title}><h4>{title}</h4><p>{text}</p></div>)}</div>
    </section>
    <section>
      <h2>{t.progression}</h2>
      <Bars rows={stages} total={total} unit={t.unit}/>
      <p className="base">{t.base} · {completed}/{total} = {percentage(completed/total)}</p>
    </section>
    <section>
      <h2>{t.reasons}</h2>
      <div className="study-pair">
        <div className="reason-plot">
          <div className="ring" aria-hidden="true" style={{'--cut':actions[0][1]/stopped*360+'deg','--end':(stopped-actions[2][1])/stopped*360+'deg'}}>{stopped}{t.unit}</div>
          <ul>{actions.map(([label,count])=><li key={label}><span>{label}</span><b>{count}{t.unit}</b></li>)}</ul>
        </div>
        <div><h4>{observation[0]}</h4><p>{observation[1]}</p></div>
      </div>
      <p className="base">{t.reasonBase}</p>
    </section>
    <section>
      <h2>{t.priorities}</h2>
      <table aria-label={t.priorities}>
        <thead><tr>{headers.map(h=><th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{actions.map(([label,count,change,metric],i)=><tr key={label}>
          <th scope="row">{headers[0]} {i+1}</th>
          {[label+' ('+count+'/'+stopped+')',change,metric].map((value,j)=><td key={j} data-label={headers[j+1]}>{value}</td>)}
        </tr>)}</tbody>
      </table>
      <h4>{recommendation[0]}</h4><p>{recommendation[1]}</p>
      <div className="comparison"><b>{t.wording}</b><del>{c.before}</del><span aria-hidden="true">→</span><strong>{c.after}</strong></div>
    </section>
    <section>
      <h2>{next[0]}</h2><p>{next[1]}</p>
      <p className="base">{t.limits}</p>
    </section>
  </article>
}



