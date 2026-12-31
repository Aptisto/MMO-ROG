import { chromium } from 'playwright'
import { fullCity } from './fixtures.mjs'
import { encode } from '../src/storage.ts'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { once } from 'node:events'

const html = await readFile('dist/index.html')
const server = createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' })
  res.end(html)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const url = 'http://127.0.0.1:' + server.address().port + '/MMO-ROG/'
const browser = await chromium.launch()
const errors = []
const traced = new WeakMap()
const observations = { browser: browser.version(), errors }
const paint = (p) =>
  p.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now())))
      )
  )
async function profile(p, key, pan = false, frames = 140) {
  if (pan) await p.keyboard.down('d')
  const result = await p.evaluate(async (frames) => {
    const stamps = []
    for (let i = 0; i < frames + 1; i++)
      stamps.push(await new Promise((resolve) => requestAnimationFrame(resolve)))
    const delta = stamps
      .slice(1)
      .map((v, i) => v - stamps[i])
      .sort((a, b) => a - b)
    const duration = stamps.at(-1) - stamps[0]
    return {
      frames,
      duration: Math.round(duration),
      fps: +((frames * 1000) / duration).toFixed(1),
      p95: +delta[Math.floor(0.95 * frames)].toFixed(1),
      worst: +delta.at(-1).toFixed(1),
      heapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
    }
  }, frames)
  if (pan) await p.keyboard.up('d')
  const stats = await traced.get(p).send('Runtime.getHeapUsage')
  result.heapMiB = +(stats.usedSize / 1048576).toFixed(2)
  observations[key] = result
  console.log(key, JSON.stringify(result))
  assert.ok(result.fps > 5, 'severe performance regression')
}
async function warnings(p) {
  assert.equal(await p.locator('#warning').isVisible(), false, await p.locator('#warning').textContent())
}
await mkdir('artifacts', { recursive: true })
const shot = async (page, name) => page.screenshot({ path: 'artifacts/' + name + '.jpg', quality: 90 })
async function start(width, height, mobile = false, deviceScaleFactor = 1) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor,
  })
  const p = await context.newPage()
  traced.set(p, await context.newCDPSession(p))
  p.setDefaultTimeout(5000)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.goto(url)
  await p.locator('#name').getByText('Велиград').waitFor()
  observations['start' + width] = Math.round(await paint(p))
  await p.waitForTimeout(350)
  await warnings(p)
  return p
}
async function state(p) {
  return p.evaluate(
    () =>
      Object.keys(localStorage)
        .filter((k) => k.startsWith('medieval.mmo.01.'))
        .map((k) => JSON.parse(JSON.parse(localStorage[k]).payload))
        .sort((a, b) => b.generation - a.generation)[0].game
  )
}
try {
  const p = await start(1440, 900)
  await shot(p, 'city')
  assert.equal(p.workers().length, 1, 'background terrain preloader')
  await profile(p, 'stationary')
  const before = await p.evaluate(() => performance.now())
  await p.click('#build')
  observations.catalogMs = Math.round((await paint(p)) - before)
  await shot(p, 'catalog')
  await p.click('[data-kind="mine"]')
  await p.waitForTimeout(500)
  await shot(p, 'placement')
  await p.mouse.click(720, 450)
  assert.ok(await p.isDisabled('#commit'), 'roads and castle cannot be built on')
  await p.mouse.click(1081, 495)
  assert.ok(await p.isEnabled('#commit'))
  await p.click('#commit')
  assert.equal((await state(p)).city.queue[0].target.kind, 'mine')
  await p.reload()
  await p.waitForTimeout(600)
  assert.equal((await state(p)).city.queue.length, 1)
  await warnings(p)
  const timer = await p.textContent('#workText')
  await p.waitForTimeout(1100)
  assert.notEqual(await p.textContent('#workText'), timer, 'work must continue after reload')
  await p.click('#world')
  await p.waitForTimeout(1400)
  await shot(p, 'world')
  await profile(p, 'worldPan', true)
  await p.click('#world')
  await p.waitForTimeout(550)
  await profile(p, 'cityPan', true)
  await p.click('[data-act=home]')
  await p.waitForTimeout(500)
  await p.locator('#work').waitFor({ state: 'hidden', timeout: 20000 })
  const done = await state(p)
  assert.equal(done.city.queue.length, 0)
  assert.equal(done.city.buildings.length, 7)
  assert.equal(await p.textContent('#rate-iron'), '+276/ч')
  await p.mouse.click(720, 430)
  await p.locator('[data-act=upgrade]').click()
  assert.equal((await state(p)).city.queue[0].target.level, 2)
  await p.click('#queue')
  await shot(p, 'queue')
  await p.click('[data-act=close]')
  await p.click('#city')
  await p.fill('#cityName', 'Град Света')
  await p.press('#cityName', 'Enter')
  assert.equal((await state(p)).city.name, 'Град Света')
  const other = await p.context().newPage()
  await other.goto(url)
  await p.locator('#warning').waitFor({ timeout: 5000 })
  assert.match(await p.textContent('#warning'), /другой вкладке/)
  await warnings(other)
  await other.close()
  await p.close()
  const m = await start(844, 390, true)
  await shot(m, 'touch')
  await profile(m, 'touchPan', true)
  await m.tap('[data-act=home]')
  await m.waitForTimeout(500)
  await m.evaluate(() => {
    for (const ev of [
      'click',
      'pointerdown',
      'pointermove',
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ]) {
      document.addEventListener(
        ev,
        (e) => console.log(ev, e.target.id, e.target.dataset.act, e.pointerId, e.clientX, e.clientY),
        true
      )
    }
  })
  m.on('console', (msg) => {
    if (/pointer|click/.test(msg.text())) console.log(msg.text())
  })
  const cdp = await m.context().newCDPSession(m)
  const touch = async (type, points) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
  await touch('touchStart', [[430, 185]])
  for (let i = 0; i < 8; i++) await touch('touchMove', [[400 - i * 24, 185]])
  await touch('touchEnd', [])
  await m.locator('#position').waitFor()
  assert.ok(await m.isHidden('#panel'))
  await m.tap('[data-act=home]')
  await m.waitForTimeout(500)
  console.log('afterHome', await m.textContent('#position'))
  assert.ok(await m.isHidden('#position'), 'tap the focus button after drag')
  await touch('touchStart', [
    [372, 195],
    [472, 195],
  ])
  await touch('touchMove', [
    [322, 195],
    [522, 195],
  ])
  await touch('touchEnd', [])
  await m.waitForTimeout(200)
  await shot(m, 'pinch')
  console.log('pinch', await m.locator('#field').getAttribute('aria-label'))
  await m.touchscreen.tap(132, 134)
  assert.match(await m.textContent('.panelHead h2'), /Ферма/, 'the pinch doubled the offset from the castle')
  await m.tap('[data-act=close]')
  await m.tap('#build')
  await m.tap('[data-kind="mine"]')
  await m.waitForTimeout(460)
  await m.touchscreen.tap(420, 195)
  assert.ok(await m.isDisabled('#commit'))
  await m.touchscreen.tap(588, 218)
  assert.ok(await m.isEnabled('#commit'))
  await m.tap('#commit')
  assert.equal((await state(m)).city.queue.length, 1)
  await m.tap('#goods')
  await shot(m, 'touch-stock')
  await m.tap('[data-act=close]')
  await m.tap('#city')
  await m.tap('[data-id="2"]')
  await m.tap('[data-act=move]')
  await m.waitForTimeout(500)
  await m.touchscreen.tap(422, 310)
  await m.tap('#commit')
  assert.equal((await state(m)).city.buildings[1].x, 6)
  await warnings(m)
  await m.close()
  const small = await start(667, 375, true, 2)
  await shot(small, 'compact')
  await traced.get(small).send('Emulation.setCPUThrottlingRate', { rate: 4 })
  await profile(small, 'smallThrottledPan', true, 105)
  await traced.get(small).send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await small.tap('#build')
  await small.tap('[data-kind=mine]')
  await small.waitForTimeout(500)
  await shot(small, 'compact-plan')
  await small.tap('#commit')
  await small.tap('#queue')
  await small.locator('progress').waitFor()
  await warnings(small)
  await small.close()
  const backups = await start(1280, 720)
  await backups.click('[data-act=settings]')
  const download = backups.waitForEvent('download')
  await backups.click('[data-act=export]')
  const backup = await (await download).path()
  await backups.click('[data-act=close]')
  await backups.click('#city')
  await backups.fill('#cityName', 'Град Заката')
  await backups.press('#cityName', 'Enter')
  await backups.click('[data-act=settings]')
  const upload = (file) => backups.locator('input[type=file]').setInputFiles(file)
  await upload({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await backups.waitForFunction(() => document.querySelector('#toast').textContent.includes('прочитать'))
  assert.equal((await state(backups)).city.name, 'Град Заката')
  await upload(backup)
  await backups.click('[data-act=restore-no]')
  assert.equal((await state(backups)).city.name, 'Град Заката')
  await upload(backup)
  await backups.click('[data-act=restore-yes]')
  await backups.reload()
  await backups.waitForTimeout(500)
  assert.equal(await backups.textContent('#name'), 'Велиград')
  await warnings(backups)
  await backups.click('[data-act=settings]')
  await upload({
    name: 'stress.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encode(fullCity(), Date.now())),
  })
  await backups.click('[data-act=restore-yes]')
  assert.equal((await state(backups)).city.buildings.length, 25)
  await backups.waitForTimeout(500)
  await profile(backups, 'fullCity')
  await shot(backups, 'dense')
  await backups.close()
  assert.deepEqual(errors, [])
  await writeFile('artifacts/report.json', JSON.stringify(observations, null, 2))
  console.log('Browser smoke tests passed', browser.version())
} finally {
  await browser.close()
  server.close()
}
