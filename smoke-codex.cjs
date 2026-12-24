// Portal and generic reader. Run build_codex.py first, then: node smoke-codex.cjs [folder]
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
    await page.goto(pathToFileURL(resolve(process.argv[2] || 'dist/codex', 'index.html')).href)
    assert.equal(await page.locator('.game').count(), 5)
    await page.click('a.game')
    await page.waitForSelector('.codexfacs a')
    assert.equal(await page.locator('.codexfacs a').count(), 2)
    const h1 = async t=>assert.equal(await page.locator('main h1').innerText(), t)
    // Search in either language, then follow the links between units and weapons.
    await page.keyboard.press('/')
    await page.fill('#query','Lamplighter')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.codexstats')
    await h1('提灯人')
    assert.match(await page.locator('.codexwp').innerText(),/信号枪[\s\S]*12"/)
    assert.match(await page.locator('main').innerText(),/每轮一次[\s\S]*指定一处目标点/)
    await page.click('.codexwp a')
    await page.waitForSelector('text=使用此武器的单位')
    assert.equal(await page.locator('.entryrow').count(), 2)
    await page.click('a[href="#u/a2"]')
    await page.waitForSelector('text=可以带领本单位的角色')
    // Stars survive a reload; removing one from the list works too.
    await page.click('[data-star="u/a2"]')
    await page.reload()
    await page.click('#nav a[href="#stars"]')
    await page.waitForSelector('main h1:text-is("我的星标")')
    assert.equal(await page.locator('main .entryrow').count(), 1)
    await page.click('main [data-star="u/a2"]')
    await page.waitForSelector('.empty')
    // Rules inside a detachment are searchable and open at the right entry.
    await page.keyboard.press('/')
    await page.fill('#query','换灯')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.hitrule')
    assert.match(await page.locator('.hitrule').innerText(),/1 CP[\s\S]*移动一处信标/)
    await page.goto(page.url().split('#')[0]+'#f/lamp')
    await page.fill('#facq','战线')
    assert.equal(await page.locator('.entryrow:visible').count(), 1)
    await page.click('#nav a[href="index.html"]')
    await page.waitForSelector('.game')
    for (const width of [1280, 390]) {
      await page.setViewportSize({width, height:800})
      for (const hash of ['', '#f/lamp', '#u/a1', '#w/0', '#rules', '#about']) {
        await page.goto(pathToFileURL(resolve(process.argv[2] || 'dist/codex', 'demo.html')).href+hash)
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth), `${width} ${hash} overflows`)
      }
    }
    assert.deepEqual(errors, [])
    console.log('codex smoke test passed')
  } finally {
    await browser.close()
  }
}
test().catch(e=>{console.error(e);process.exitCode=1})
