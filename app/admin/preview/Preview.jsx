'use client'
import {useState,useEffect} from 'react'
import {Workspace} from '../Desk'

import {subscribe,resetPreview,save} from './store'

export default function Preview(){
  const [data,setData]=useState(null)
  const [revision,reset]=useState(0)
  useEffect(()=>subscribe(setData),[])
  if(!data)return null
  return <Workspace key={revision} data={data} persist={save} access={<>
    <a className="preview-jobs" target="_blank" rel="noopener" href="/testers?preview=1#open-studies">모집 화면 보기 ↗</a>
    <button className="btn" onClick={()=>{resetPreview();reset(n=>n+1)}}>예시 데이터 초기화</button>
  </>}/>
}
