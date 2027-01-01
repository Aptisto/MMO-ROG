import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// No credentials or existing browser state are used in this public check.
const url = 'https://aptisto.github.io/MMO-ROG/'
const expected = process.argv.includes('--match') ? await readFile('dist/index.html') : null
const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const response = await page.goto(url + '?check=' + Date.now(), { timeout: 30000 })
  assert.equal(response.status(), 200)
  const bytes = await response.body()
  if (expected) assert.ok(bytes.equals(expected), 'Pages returned a different build')
  assert.match(await page.title(), /MEDIEVAL MMO/)
  await page.waitForSelector('#name')
  assert.equal(await page.textContent('#name'), 'Велиград')
  await page.click('#build')
  await page.click('[data-kind=mine]')
  await page.click('#commit')
  await page.reload()
  await page.waitForSelector('#work')
  await page.waitForTimeout(700)
  assert.ok(await page.isHidden('#warning'))
  assert.match(await page.textContent('#workText'), /Рудник/)
  assert.deepEqual(errors, [])
  console.log(
    'PUBLIC OK',
    url,
    response.status(),
    bytes.length,
    'bytes, city → build → reload',
    expected ? 'identical to dist' : ''
  )
} finally {
  await browser.close()
}
