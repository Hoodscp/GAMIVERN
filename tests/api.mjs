import assert from 'node:assert/strict'
import {projectKeys,testerKeys,policyVersion} from '../app/fields.js'
Object.assign(process.env,{NEXT_PUBLIC_SUPABASE_URL:'https://mock.invalid',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'public-test',SUPABASE_SECRET_KEY:'private-test',INTAKE_ENABLED:'true',RESEND_API_KEY:'mock',MAIL_FROM:'from@example.org',ADMIN_NOTIFY_EMAIL:'admin@example.org'})
const {GET,POST}=await import('../app/api/desk/route.js')
const id='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'
let admin=false,latest
const ok=v=>Response.json(v)
global.fetch=async(url,options)=>{
  const u=new URL(url)
  if(u.hostname==='api.resend.com')return new Response(null,{status:503})
  assert.equal(u.hostname,'mock.invalid')
  if(u.pathname==='/auth/v1/user')return ok({id,email:'verified@example.org',email_confirmed_at:new Date().toISOString(),identities:[{provider:'google'}]})
  if(u.pathname.endsWith('/rpc/gv_is_admin'))return ok(admin)
  if(options.method==='GET'){
    if(u.searchParams.has('status')){
      assert.equal(u.searchParams.get('status'),'eq.open')
      assert(!u.searchParams.get('select').includes('inquiry_id'))
    }
    return ok([])
  }
  latest=JSON.parse(options.body)
  return ok({id})
}
function req(body,session=true){
  const r=new Request('http://localhost/api/desk?view=admin',{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...(session?{Authorization:'Bearer test'}:{})},body:JSON.stringify(body)})
  r.nextUrl=new URL(r.url)
  return r
}
const details=keys=>Object.fromEntries(keys.filter(k=>k!=='email').map(k=>[k,'test']))
const common={website:'',consent:policyVersion}
const inquiry={...common,kind:'inquiry',email:'a@example.org',details:details(projectKeys)}
const application={...common,kind:'application',adult:true,recruitment_id:id,details:details(testerKeys)}
assert.equal((await GET(req(undefined,false))).status,403)
assert.equal((await GET(req())).status,403)
const publicRequest=req(undefined,false)
publicRequest.nextUrl.search=''
assert.equal((await GET(publicRequest)).status,200)
assert.equal((await POST(req({...inquiry,website:'spam'},false))).status,400)
assert.equal((await POST(req({...inquiry,consent:null},false))).status,400)
assert.equal((await POST(req(inquiry,false))).status,201)
assert.equal(latest.email,inquiry.email)
assert.equal((await POST(req(application,false))).status,401)
assert.equal((await POST(req({...application,email:'bad@example.org'}))).status,400)
assert.equal((await POST(req(application))).status,201)
assert.equal(latest.email,'verified@example.org')
const change={kind:'applications',id,status:'selected',notes:'ok'}
assert.equal((await POST(req(change))).status,403)
admin=true
assert.equal((await GET(req())).status,200)
assert.equal((await POST(req(change))).status,200)
assert.equal((await POST(req({...change,user_id:id}))).status,400)
console.log('API checks passed using mocked Auth, PostgREST and failed notification delivery')
