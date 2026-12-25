'use client'
import {useState,useEffect} from 'react'
import {createClient} from '@supabase/supabase-js'

let client
const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const ready=Boolean(url&&key)
function auth(){
  client??=createClient(url,key,{auth:{flowType:'pkce'}})
  return client.auth
}
export function useSession(){
  const [session,setSession]=useState(null)
  useEffect(()=>{
    if(!ready)return
    const {data}=auth().onAuthStateChange((event,value)=>setSession(value))
    return ()=>data.subscription.unsubscribe()
  },[])
  return session
}
export async function request(path='',payload,session){
  const headers={'Content-Type':'application/json'}
  if(session)headers.Authorization='Bearer '+session.access_token
  const res=await fetch('/api/desk'+path,{cache:'no-store',headers,method:payload?'POST':'GET',body:payload?JSON.stringify(payload):undefined})
  const data=await res.json()
  if(!res.ok)throw new Error(data.error)
  return data
}
export function Access({admin=false,session,t}){
  const [email,setEmail]=useState('')
  const [sent,setSent]=useState(false)
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState(false)
  async function run(fn){
    setBusy(true);setError(false)
    try{if((await fn()).error)setError(true)}catch{setError(true)}
    finally{setBusy(false)}
  }
  if(!ready)return <p role="status">{t.setup}</p>
  return <div className="access">
    {session?<><span>{session.user.email}</span> <button type="button" onClick={()=>run(()=>auth().signOut({scope:'local'}))}>{t.logout}</button></>:<>
      <button type="button" disabled={busy} className="btn" onClick={()=>run(()=>auth().signInWithOAuth({
        provider:'google',options:{redirectTo:location.origin+(admin?'/admin':'/testers'),queryParams:{prompt:'select_account'}}
      }))}>{t.google}</button>
      {!admin&&<form onSubmit={e=>{
        e.preventDefault()
        const token=new FormData(e.currentTarget).get('code')
        run(async()=>{
          if(sent)return auth().verifyOtp({email,token:token.trim(),type:'email'})
          const result=await auth().signInWithOtp({email})
          if(!result.error)setSent(true)
          return result
        })
      }}>
        <label>Email<input required type="email" autoComplete="email" readOnly={sent} value={email} onChange={e=>setEmail(e.target.value.trim())}/></label>
        {sent&&<label>{t.code}<input required name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}"/></label>}
        <button disabled={busy} className="btn primary">{sent?t.verify:t.send}</button>
        {sent&&<button type="button" onClick={()=>setSent(false)}>{t.change}</button>}
      </form>}
    </>}
    {error&&<p role="alert">{t.error}</p>}
  </div>
}
