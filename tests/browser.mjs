import { chromium } from 'playwright'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { once } from 'node:events'

const html=await readFile('dist/index.html')
const server=createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'})
  res.end(html)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/MMO-ROG/'
const browser=await chromium.launch()
const errors=[]
await mkdir('artifacts',{recursive:true})
const shot=async(page,name)=>page.screenshot({path:'artifacts/'+name+'.jpg',quality:90})
async function start(width,height,mobile=false){
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1})
  p.setDefaultTimeout(5000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.goto(url)
  await p.locator('#name').getByText('Велиград').waitFor()
  await p.waitForTimeout(600)
  return p
}
async function state(p){
  return p.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('medieval.mmo.01.'))
    .map(k=>JSON.parse(JSON.parse(localStorage[k]).payload)).sort((a,b)=>b.generation-a.generation)[0].game)
}
try{
  const p=await start(1440,900)
  await shot(p,'city')
  await p.click('#build')
  await shot(p,'catalog')
  await p.click('[data-kind="mine"]')
  await p.waitForTimeout(500)
  await shot(p,'placement')
  await p.click('#commit')
  assert.equal((await state(p)).city.queue[0].target.kind,'mine')
  await p.reload()
  await p.waitForTimeout(600)
  assert.equal((await state(p)).city.queue.length,1)
  await p.click('#world')
  await p.waitForTimeout(1500)
  await shot(p,'world')
  await p.close()
  const m=await start(844,390,true)
  await shot(m,'touch')
  await m.tap('#build')
  await m.tap('[data-kind="mine"]')
  await m.tap('#commit')
  assert.equal((await state(m)).city.queue.length,1)
  await m.close()
  assert.deepEqual(errors,[])
  await writeFile('artifacts/report.json',JSON.stringify({browser:browser.version(),errors}))
  console.log('Browser smoke tests passed',browser.version())
} finally {
  await browser.close()
  server.close()
}
