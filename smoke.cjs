// Run with Node.js and Playwright, using the installed Chrome or a bundled Chromium.
const assert = require('node:assert/strict')
const {resolve} = require('node:path')
const {pathToFileURL} = require('node:url')
const {chromium} = require('playwright')

async function test() {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || undefined})
  try {
    const page = await browser.newPage()
    const errors = []
    page.setDefaultTimeout(4500)
    page.on('pageerror', e=>errors.push(e.message))
    page.on('request', r=>{if (/^https?:/.test(r.url())) errors.push(r.url())})
    const url = pathToFileURL(resolve(process.argv[2] || 'index.html')).href
    await page.goto(url)
    await page.waitForSelector('.tile6')
    assert.equal(await page.locator('.tile6').count(), 5)
    await page.click('[data-star="1000"]')
    await page.click('#nav a[href="#stars"]')
    await page.click('[data-run="add:1000"]')
    const cost = async n=>assert.equal(await page.locator('[data-price6]').innerText(), n+' 分')
    await cost(40)
    await page.fill('[data-cnt="0-0"]', '2')
    await cost(52)
    await page.click('details:has([data-cnt="1-0"]) summary')
    await page.fill('[data-cnt="1-0"]','1')
    await cost(57)
    await page.check('[data-cnt="2-0"]')
    await cost(65)
    await page.reload()
    await cost(65)
    const [download] = await Promise.all([
      page.waitForEvent('download'), page.click('[data-run="export"]')
    ])
    assert.match(download.suggestedFilename(), /\.txt$/)
    await page.keyboard.press('/')
    await page.fill('#query','Beacon Patrol')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.stats3')
    assert.match(await page.locator('main h1').innerText(),/远灯巡逻队/)
    for (const width of [1280,360]) {
      await page.setViewportSize({width,height:860})
      for (const route of ['home','stars','army','build','all','org','traits','history','weapons','rules','gear','about','e/1000','e/2000','e/3000','e/4000','e/5000']) {
        await page.goto(url+'#'+route)
        await page.waitForFunction(id=>id.startsWith('e/')?entry?.id===Number(id.slice(2)):current===id,route)
        const content = await page.locator('main').innerText()
        assert.doesNotMatch(content,/undefined|NaN/,route)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route)
      }
    }
    assert.deepEqual(errors,[])
    console.log('Demo checks passed:',url)
  } finally {
    await browser.close()
  }
}
test().catch(e=>{console.error(e);process.exitCode=1})
