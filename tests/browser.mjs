import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { exercise, url } from './browser-helpers.mjs'

await exercise(
  async ({
    page,
    first,
    click,
    act,
    frames,
    ready,
    capture,
    search,
    select,
    change,
    reset,
    download,
  }) => {
    const period = async key => {
      await click('#sceneTime')
      await click('[data-period="' + key + '"]')
      await frames()
    }
    const check = async (time, on, mode = '自动') => {
      assert.equal(await first('body').getAttribute('data-light'), time)
      assert.equal(await first('#lampSwitch').getAttribute('aria-pressed'), String(on))
      assert.equal(await first('#lampState').textContent(), mode)
      assert.equal(
        await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme),
        time === 'night' ? 'dark' : 'light',
      )
    }
    const tick = async (h, m = 0) => {
      await page.clock.setFixedTime(new Date(2026, 5, 21, h, m))
      await page.evaluate(() => window.dispatchEvent(new Event('focus')))
      await frames()
    }
    const field = (key, axis) =>
      first('[data-editor="' + key + '"]:visible [data-resize-value="' + axis + '"]')
    const value = async (key, axis) => Number(await field(key, axis).inputValue())
    const ps = key => click('#psSwitcher [data-action="' + key + '"]')
    const bulb = () => click('#lampSwitch')
    await tick(17, 59)
    await check('light', false)
    await capture('room-day')
    await tick(18)
    await check('dusk', false)
    await tick(19)
    await check('night', true)
    await capture('room-night')
    await bulb()
    await check('night', false, '手动')
    await tick(6)
    await check('light', false, '手动')
    await tick(23)
    await check('night', false, '手动')
    await capture('night-lights-off')
    await click('#sceneTime')
    await click('#lampFollow')
    await check('night', true)
    await tick(6)
    await check('light', false)
    await period('night')
    await tick(9)
    await check('night', true)
    await period('light')
    await bulb()
    await check('light', true, '手动')
    await period('auto')
    await check('light', true, '手动')
    await click('#sceneTime')
    await click('#lampFollow')
    await check('light', false)
    console.log('Clock boundaries, color scheme, manual overrides and automatic lighting passed.')
    await search('木板')
    await capture('mount-side')
    await act('socketSide')
    await capture('outlet')
    await act('endOutlet')
    await search('PS5')
    const edition = k => first('[data-set="psEdition"][data-val="' + k + '"]:visible')
    assert.equal(await edition('digital').getAttribute('aria-pressed'), 'true')
    assert.equal(await value('ps', 'w'), 80)
    await capture('ps5-digital')
    await ps('psBack')
    await ps('psWire')
    await capture('ps5-ports')
    await ps('psFront')
    await edition('disc').click()
    assert.equal(await value('ps', 'w'), 96)
    await capture('ps5-disc')
    await edition('digital').click()
    await ps('leavePs')
    await click('[data-home="room"]')
    await search('机箱尺寸')
    assert.equal(await value('pc', 'w'), 220)
    await change('pc', 'w', 251.5)
    assert.equal(await value('pc', 'w'), 251.5)
    await change('pc', 'd', 382)
    await change('pc', 'h', 427)
    await period('night')
    await bulb()
    await click('#shotCreate')
    await reset('pc')
    assert.equal(await value('pc', 'w'), 220)
    await period('light')
    await click('#snapshotToggle')
    await click('[data-shot="go"]')
    await check('night', false, '手动')
    assert.equal(await value('pc', 'w'), 251.5)
    const saved = await download('save', 'saved-copy.html')
    await page.goto(pathToFileURL(saved).href)
    await ready()
    await check('night', false, '手动')
    assert.equal(await value('pc', 'd'), 382)
    await reset('pc')
    await period('light')
    await click('#sceneTime')
    await click('#lampFollow')
    await page.goto(url)
    await ready()
    await check('light', false)
    console.log('Monitor backboard, PS5 editions and snapshots including offline HTML passed.')
    await select('piano')
    const slider = first('[data-editor="piano"] [data-resize="w"]')
    await slider.scrollIntoViewIfNeeded()
    const rect = await slider.boundingBox()
    const y = rect.y + rect.height * 0.5
    await page.mouse.move(rect.x + rect.width * 0.31, y)
    await page.mouse.down()
    await page.mouse.move(rect.x + rect.width * 0.39, y, { steps: 5 })
    await frames()
    const changed = await value('piano', 'w')
    assert.notEqual(changed, 130)
    await page.mouse.up()
    await frames()
    assert.equal(await value('piano', 'w'), changed)
    await act('undo')
    await frames()
    assert.equal(await value('piano', 'w'), 130)
    await change('piano', 'w', 123.5)
    await change('piano', 'd', 32.3)
    assert.equal(Number(await first('[data-hnum="gap"]').inputValue()), 6)
    await reset('piano')
    await select('desk')
    await change('desk', 'h', 81)
    await select('cab')
    assert.equal(Number(await first('[data-hnum="o.y"]').inputValue()), 131)
    await select('desk')
    await reset('desk')
    for (const [key, axis, native, custom] of [
      ['mouse', 'w', 65, 70],
      ['screen', 'w', 614.3, 640],
      ['ps', 'h', 366, 400],
      ['ap', 'w', 22.5, 24],
      ['seat', 'h', 45, 47],
    ]) {
      await select(key)
      assert.equal(await value(key, axis), native)
      await change(key, axis, custom)
      assert.equal(await value(key, axis), custom)
      await reset(key)
      assert.equal(await value(key, axis), native)
    }
    await click('[data-htab="add"]')
    await click('[data-hopt="library"][data-choice="floor"]')
    await click('[data-create="shelf"]')
    await change('new1', 'h', 66)
    await reset('new1')
    assert.equal(await value('new1', 'h'), 58)
    await click('[data-layer-op="toggle"]')
    for (const key of ['new1', 'mouse', 'psRBottom', 'screen']) {
      const a = first('[data-alpha="' + key + '"]')
      await click('#layerSide [data-eye="' + key + '"]')
      assert.equal(await a.inputValue(), '0')
      await a.fill('34')
      await frames()
      assert.equal(await a.inputValue(), '34')
      await a.fill('100')
    }
    await click('[data-layer-op="close"]')
    await search('彩蛋')
    await capture('drawer')
    await act('leaveCollection')
    await search('路由器背面')
    await capture('ax3000t')
    await click('[data-look="overview"]')
    await page.setViewportSize({ width: 390, height: 844 })
    await period('night')
    await check('night', true)
    await capture('mobile-night')
    await click('[data-hact="expand"]')
    await bulb()
    await check('night', false, '手动')
    await click('[data-hact="expand"]')
    await search('PS5')
    await ps('psBack')
    await capture('mobile-ps5')
    await ps('leavePs')
    await page.setViewportSize({ width: 320, height: 640 })
    assert.ok(await first('#lampSwitch').isVisible())
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
    console.log(
      'Live resize, reversion, undo, added furniture, child layers, details and mobile controls passed.',
    )
  },
)
