import {createClient} from '@supabase/supabase-js'
import {z} from 'zod'
import {projectKeys,testerKeys,jobs,inquiryStates,applicationStates,postingStates,policyVersion} from '../../fields.js'

const url=process.env.NEXT_PUBLIC_SUPABASE_URL
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
const secret=process.env.SUPABASE_SECRET_KEY
const configured=Boolean(url&&key&&secret)
const enabled=configured&&process.env.INTAKE_ENABLED==='true'
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}})
const fail=(error,status=400)=>response({error},status)
const text=z.string().trim().min(1).max(1500)
const uuid=z.uuid()
const submission=keys=>z.strictObject(Object.fromEntries(keys.filter(k=>k!=='email').map(k=>[k,text])))
const common={consent:z.literal(policyVersion),website:z.literal('')}
const intake=z.discriminatedUnion('kind',[
  z.strictObject({...common,kind:z.literal('inquiry'),details:submission(projectKeys),email:z.email().max(254)}),
  z.strictObject({...common,kind:z.literal('application'),details:submission(testerKeys),adult:z.literal(true),recruitment_id:uuid.nullable()})
])
const update={id:uuid,notes:z.string().max(5000)}
const changes=z.discriminatedUnion('kind',[
  z.strictObject({...update,kind:z.literal('inquiries'),status:z.enum(Object.keys(inquiryStates)),follow_up:z.iso.date().nullable()}),
  z.strictObject({...update,kind:z.literal('applications'),status:z.enum(Object.keys(applicationStates))}),
  z.strictObject({kind:z.literal('recruitments'),id:uuid.optional(),inquiry_id:uuid.nullable(),
    ...Object.fromEntries(jobs.map(k=>[k,text])),deadline:z.iso.datetime(),status:z.enum(Object.keys(postingStates))})
])
function db(token){
  return createClient(url,token?key:secret,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
    global:token?{headers:{Authorization:'Bearer '+token}}:{}
  })
}
async function identity(req,admin=false){
  const token=req.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1]
  if(!token)return null
  const client=db(token)
  const {data:{user},error}=await client.auth.getUser(token)
  if(error||!user?.email_confirmed_at||!user.email)return null
  if(admin){
    if(!user.identities?.some(i=>i.provider==='google'))return null
    const check=await client.rpc('gv_is_admin')
    if(check.error||check.data!==true)return null
  }
  return {client,user}
}
export async function GET(req){
  if(!enabled&&req.nextUrl.searchParams.get('view')!=='admin')return response({jobs:[],enabled:false})
  if(req.nextUrl.searchParams.get('view')==='admin'&&!req.headers.get('authorization'))return fail('forbidden',403)
  if(!configured)return fail('setup',503)
  if(req.nextUrl.searchParams.get('view')==='admin'){
    const auth=await identity(req,true)
    if(!auth)return fail('forbidden',403)
    const result={}
    for(const table of ['inquiries','recruitments','applications']){
      const records=[]
      for(let offset=0;;offset+=250){
        const {data,error}=await auth.client.from(table).select('*').order('created_at',{ascending:false}).order('id').range(offset,offset+249)
        if(error)return fail('database',503)
        records.push(...data)
        if(data.length<250)break
      }
      result[table]=records
    }
    return response({...result,enabled})
  }
  const {data,error}=await db().from('recruitments').select(['id',...jobs].join(',')).eq('status','open').gt('deadline',new Date().toISOString()).order('deadline')
  return error?fail('database',503):response({jobs:data,enabled:true})
}
async function notify(table,id){
  const {RESEND_API_KEY,MAIL_FROM,ADMIN_NOTIFY_EMAIL}=process.env
  if(!RESEND_API_KEY||!MAIL_FROM||!ADMIN_NOTIFY_EMAIL)return
  try{
    const result=await fetch('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(4500),
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':id},
      body:JSON.stringify({from:MAIL_FROM,to:[ADMIN_NOTIFY_EMAIL],
        subject:table==='inquiries'?'GAMIVERN · 신규 프로젝트 문의':'GAMIVERN · 신규 테스터 지원',
        text:'관리자 페이지에서 접수 내용을 확인하세요. 접수번호 '+id})
    })
    if(result.ok)await db().from(table).update({notified:true}).eq('id',id)
  }catch{console.warn('Admin notification pending',id)}
}
export async function POST(req){
  if(!configured)return fail('setup',503)
  if(!req.headers.get('content-type')?.startsWith('application/json')||req.headers.get('sec-fetch-site')==='cross-site')return fail('invalid',403)
  if(Number(req.headers.get('content-length'))>32000)return fail('invalid',413)
  const raw=await req.text()
  if(raw.length>32000)return fail('invalid',413)
  let body
  try{body=JSON.parse(raw)}catch{return fail('invalid')}
  if(['inquiry','application'].includes(body?.kind)){
    if(!enabled)return fail('setup',503)
    const parsed=intake.safeParse(body)
    if(!parsed.success)return fail('invalid')
    const {kind,details,consent,email,recruitment_id}=parsed.data
    const row={details,consent_version:consent}
    const table=kind==='application'?'applications':'inquiries'
    if(kind==='application'){
      const auth=await identity(req)
      if(!auth)return fail('signin',401)
      Object.assign(row,{user_id:auth.user.id,email:auth.user.email,recruitment_id,adult:true})
    }else row.email=email.toLowerCase()
    const {data,error}=await db().from(table).insert(row).select('id').single()
    if(error?.code==='23505')return fail('duplicate',409)
    if(error?.code==='P0001')return fail('closed',409)
    if(error)return fail('database',503)
    await notify(table,data.id)
    return response({id:data.id},201)
  }
  const auth=await identity(req,true)
  if(!auth)return fail('forbidden',403)
  const parsed=changes.safeParse(body)
  if(!parsed.success)return fail('invalid')
  const {kind,id,...fields}=parsed.data
  const table=auth.client.from(kind)
  const query=id?table.update(fields).eq('id',id):table.insert(fields)
  const {data,error}=await query.select('id').single()
  return error?fail('database',409):response(data)
}
