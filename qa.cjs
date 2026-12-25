const {chromium}=require('playwright')
const assert=require('node:assert')
;(async()=>{
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({reducedMotion:'reduce'})
p.setDefaultTimeout(6000)
p.on('pageerror',e=>console.error(e.message))
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,90))})
await p.goto(process.env.BASE_URL || 'http://127.0.0.1:3000',{waitUntil:'networkidle'})
for(const width of [1366,320,390,768,820,1051,1201]){
await p.setViewportSize({width,height:850})
for(const key of ['en','ko','ja','zh-CN','zh-TW','fr','de']){
await p.click('header .lang')
if(width===1366&&key==='ko')await p.screenshot({path:'languages.png'})
await p.click('header .choices [lang="'+key+'"]')
await p.waitForSelector('html[lang="'+key+'"]')
if(width===1366&&key==='en')await p.screenshot({path:'preview.png'})
const issues=await p.evaluate(()=>{
const bad=[]
if(document.documentElement.scrollWidth>innerWidth)bad.push('overflow')
for(const e of document.querySelectorAll('a,button,.steps span,h1,summary,nav,.actions')){
const r=e.getBoundingClientRect()
if(!r.width)continue
if(r.right>innerWidth||r.left<0||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline')bad.push(e.className||e.tagName)
}
return bad})
assert.deepEqual(issues,[],width+' '+key+' '+issues)
}
if(width===320||width===1366){
await p.click('.hero .btn:not(.primary)')
await p.waitForSelector('.study')
assert.equal(await p.locator('.study section').count(),5)
await p.click('#contact .btn')
assert.equal(await p.locator('dialog input:not([type=hidden]):not(.trap)').count(),8)
await p.fill('#mail-user','hello')
await p.selectOption('.address select','naver.com')
assert.equal(await p.inputValue('.address input[type=hidden]'),'hello@naver.com')
await p.fill('#mail-user','studio@example.org')
assert.equal(await p.inputValue('.custom-domain'),'example.org')
assert(await p.locator('.custom-domain').evaluate(e=>e.checkValidity()))
await p.selectOption('#product-type',{index:1})
assert.equal(await p.locator('form').evaluate(f=>Array.from(new FormData(f).values())[2]),'studio@example.org')
await p.selectOption('#product-type',{index:7})
await p.fill('.product-type input','Custom')
assert.equal(await p.locator('form').evaluate(f=>Array.from(new FormData(f).values())[4]),'Custom')
assert(await p.locator('dialog').evaluate(e=>e.scrollWidth<=e.clientWidth))
await p.click('dialog .btn')
assert(await p.locator('dialog input:invalid').count())
await p.keyboard.press('Escape')
if(width<1051)await p.click('.menu')
await p.click('nav a[href="/testers"]')
await p.waitForSelector('.testers')
await p.waitForSelector('html[lang=de]')
await p.click('.testers .actions button')
await p.waitForSelector('dialog[open]')
await p.waitForSelector('dialog p')
await p.click('#close')
await p.click('.theme')
await p.reload({waitUntil:'networkidle'})
await p.waitForSelector('html[lang=de]')
async function tab(slug){
 if(width<1051)await p.click('.menu')
 await p.click('nav a[href="/'+slug+'"]')
 await p.waitForSelector('nav a[aria-current=page][href="/'+slug+'"]',{state:'attached'})
 await p.waitForSelector('html[lang=de]')
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
}
await tab('about')
await tab('services')
await p.goBack()
await p.waitForSelector('#about')
await p.goForward()
await p.waitForSelector('#services')
await p.waitForSelector('html[lang=de]')
await p.click('#faq summary')
await p.waitForSelector('#faq details[open]')
await p.click('.quick button:last-child')
await p.waitForSelector('dialog form')
await p.click('#close')
await p.click('.quick button:first-child')
await p.waitForFunction(()=>scrollY===0)
await p.click('header .lang')
await p.click('header .choices [lang=en]')
assert.equal(await p.locator('footer a').count(),2)
await p.click('.brand')
await p.waitForSelector('.hero')
}
}
await p.setViewportSize({width:1366,height:850})
await p.click('header .lang')
await p.click('header .choices [lang=en]')
await p.emulateMedia({reducedMotion:'no-preference'})
for(let i=1;i<=2;i++){
  await p.waitForSelector('.controls button:nth-child('+(i+1)+')[aria-pressed=true]',{timeout:4000})
  await p.waitForTimeout(550)
  await p.locator('figure').screenshot({path:'slide'+i+'.png'})
}
await p.click('.controls button:last-child')
assert.equal(await p.locator('.controls button:last-child').getAttribute('aria-label'),'Play')
const admin=await p.request.get(new URL('/api/desk?view=admin',p.url()).href)
assert.equal(admin.status(),403)
await p.goto(new URL('/admin',p.url()).href)
await p.waitForSelector('.desk.login')
assert.equal(await p.locator('.records').count(),0)
console.log('49 layouts and unauthenticated admin checks passed')
}finally{await browser.close()}
})()








