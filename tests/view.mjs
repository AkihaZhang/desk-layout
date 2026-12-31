import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { exercise, url } from './browser-helpers.mjs'

function checkLayout() {
  const problems = []
  const canvas = document.querySelector('#view canvas')
  const rect = canvas.getBoundingClientRect()
  const stage = document.querySelector('#stage').getBoundingClientRect()
  const header = document.querySelector('.appbar')
  const near = (a, b) => Math.abs(a - b) < 1.5
  if (!near(stage.width, rect.width) || !near(stage.height, rect.height)) problems.push('canvas size')
  if (Math.abs(rect.width / rect.height / (canvas.width / canvas.height) - 1) > 0.008)
    problems.push('aspect ratio')
  if (header.scrollWidth > innerWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1)
    problems.push('horizontal overflow')
  const viewing = document.body.classList.contains('observing')
  if (viewing && (!near(rect.width, innerWidth) || !near(rect.bottom, innerHeight)))
    problems.push('viewer clipping')
  if (!viewing && !document.body.classList.contains('expanded')) {
    const editor = document.querySelector(
      document.body.classList.contains('in-house') ? '#wholePanel' : '#sidebar',
    )
    if (editor.clientHeight < 85) problems.push('editor is too short to use')
  }
  const buttons = [
    ...document.querySelectorAll(
      '.appbar button, .views button, .roomcams button, #skyTools > button, .zoom button, .toolbar button, .roomtools button, .tabs button',
    ),
  ]
  for (const el of new Set(buttons)) {
    const b = el.getBoundingClientRect()
    if (!b.width || !b.height || el.closest('dialog,[hidden]')) continue
    if (
      b.x < -1 ||
      b.y < -1 ||
      b.right > innerWidth + 1 ||
      b.bottom > innerHeight + 1 ||
      !el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)) ||
      el.scrollWidth > el.clientWidth + 1
    )
      problems.push('clipped or blocked ' + (el.textContent.trim() || el.getAttribute('aria-label')))
  }
  return problems
}

await exercise(async ({ page, first, click, act, search, capture, frames, download, change }) => {
  const state = async name => {
    const file = await download('save', name + '.html')
    const html = await readFile(file, 'utf8')
    return JSON.parse(html.match(/<script type="application\/json" id="saved">([\s\S]*?)<\/script>/)[1])
  }
  const geometry = async (w, h) => {
    if (w) await page.setViewportSize({ width: w, height: h })
    await frames()
    const problems = await page.evaluate(checkLayout)
    assert.deepEqual(problems, [], JSON.stringify(page.viewportSize()) + ' ' + problems.join(', '))
  }
  const expectFull = async yes => {
    await page.waitForFunction(state => !!document.fullscreenElement === state, yes, { timeout: 4000 })
    await frames()
    assert.equal(await first('#fullscreenToggle').getAttribute('aria-pressed'), String(yes))
    assert.equal(
      await first('#fullscreenToggle')
        .textContent()
        .then(t => t.trim()),
      yes ? '退出全屏' : '全屏',
    )
    if (yes)
      assert.equal(
        await page.evaluate(() => document.fullscreenElement === document.documentElement),
        true,
      )
    await geometry()
  }
  const expectViewer = async yes => {
    await frames()
    assert.equal(await first('#viewToggle').getAttribute('aria-pressed'), String(yes))
    assert.equal(
      await first('#viewToggle')
        .textContent()
        .then(t => t.trim()),
      yes ? '返回编辑' : '观赏模式',
    )
    if (yes) {
      const hidden =
        'aside,.toolbar,.roomtools,.schemebar,.righttools,#motionControl,#featureDock,#homeLabels,#viewportLabels,#key,#drawerSwitcher,#socketSwitcher,#psSwitcher,#layerIndicator,[data-action=port]'
      assert.deepEqual(
        await page.evaluate(
          s =>
            [...document.querySelectorAll(s)]
              .filter(e => e.getClientRects().length)
              .map(e => e.id || e.className),
          hidden,
        ),
        [],
      )
      for (const sel of ['#sceneTime', '#lampSwitch', '.modebar', '.zoom', '#fullscreenToggle'])
        assert.equal(await first(sel).isVisible(), true, sel)
    } else assert.equal(await first('.righttools').isVisible(), true)
  }
  const toggle = async yes => {
    await click('#viewToggle')
    await expectViewer(yes)
  }
  const period = async k => {
    await click('#sceneTime')
    await click('[data-period=' + k + ']')
    await frames()
  }
  const drag = async (u, v) => {
    const rect = await first('#view canvas').boundingBox()
    const x = rect.x + rect.width * u,
      y = rect.y + rect.height * v
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 91, y - 38, { steps: 7 })
    await page.mouse.up()
    await frames()
  }
  const shortcutChecks = async () => {
    for (const key of [
      'h',
      'r',
      'ArrowLeft',
      'Shift+ArrowUp',
      'Delete',
      'Control+z',
      'Control+Shift+z',
      '/',
      'Control+k',
    ])
      await page.keyboard.press(key)
    assert.equal(await first('#featurePanel').isVisible(), false)
    assert.equal(await first('#featureSearch').getAttribute('aria-expanded'), 'false')
  }
  assert.equal(await page.title(), '桌面布局规划')
  assert.equal(await first('.brand h1').textContent(), '桌面布局规划')
  await period('light')
  await capture('editor-day')
  await click('#fullscreenToggle')
  await expectFull(true)
  await toggle(true)
  await capture('viewer-fullscreen')
  await page.keyboard.press('Escape')
  await expectFull(false)
  await expectViewer(true)
  await period('night')
  assert.equal(await first('body').getAttribute('data-light'), 'night')
  assert.equal(await first('#lampSwitch').getAttribute('aria-pressed'), 'true')
  await click('#lampSwitch')
  await period('light')
  await period('night')
  assert.equal(await first('#lampSwitch').getAttribute('aria-pressed'), 'false')
  await click('#sceneTime')
  await click('#lampFollow')
  await capture('viewer-night')
  await click('[data-look=frontDoor]')
  await capture('viewer-door')
  await click('[data-look=overview]')
  await toggle(false)
  await search('全屏')
  await expectFull(true)
  await click('#fullscreenToggle')
  await expectFull(false)
  await search('观赏模式')
  await expectViewer(true)
  await toggle(false)
  console.log(
    'Real fullscreen, fullscreenchange, Esc, independent read-only mode, search and lighting passed.',
  )

  await click('[data-htab=add]')
  await click('[data-hopt=library][data-choice=floor]')
  await click('[data-create=shelf]')
  await change('new1', 'h', 66)
  await click('[data-hact=tape]')
  const before = await state('before-view')
  assert.equal(before.r.o.new1.h, 66)
  await toggle(true)
  await shortcutChecks()
  // Even scripted activation of collapsed controls must not reach app handlers.
  const count = await page.evaluate(() => {
    const qs = [
      '[data-layout=swap]',
      '[data-scheme=B]',
      '[data-hact=duplicate]',
      '[data-hact=delete]',
      '[data-hact=hide]',
      '[data-reset-size]',
      '[data-action=undo]',
      '[data-hact=drawers]',
      '#shotCreate',
      '[data-layer-op=toggle]',
    ]
    let attempted = 0
    for (const q of qs) {
      const el = document.querySelector(q)
      if (el) {
        attempted++
        el.click()
      }
    }
    const el = document.querySelector('[data-editor=new1] [data-resize-value=h]')
    el.value = '90'
    for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }))
    return attempted
  })
  assert.ok(count >= 8, 'editing actions were not exercised')
  await click('[data-look=overview]')
  await drag(0.385, 0.724)
  await act('plus')
  await frames()
  assert.equal(await first('#zoomvalue').textContent(), '120%')
  await click('[data-home=desk]')
  await expectViewer(true)
  await click('[data-camera=front]')
  await drag(0.44, 0.43)
  await shortcutChecks()
  await act('plus')
  await frames()
  await toggle(false)
  const rotated = await state('rotated-view')
  assert.notDeepEqual(rotated.camera.position, before.camera.position)
  assert.notDeepEqual(rotated.roomCamera.position, before.roomCamera.position)
  for (const key of ['r', 'plans', 'which', 'g', 'bookmarks'])
    assert.deepEqual(rotated[key], before[key], 'read-only edits to ' + key)
  assert.equal(rotated.ui.drawers, before.ui.drawers)
  await click('[data-home=room]')
  await click('[data-look=frontDoor]')
  const atDoor = await state('at-door')
  await click('[data-layer-op=toggle]')
  await click('[data-layer-op=brush]')
  await toggle(true)
  await page.keyboard.down('w')
  await page.waitForTimeout(360)
  await page.keyboard.up('w')
  await drag(0.52, 0.5)
  await toggle(false)
  await click('[data-layer-op=close]')
  const walked = await state('walked-view')
  assert.notDeepEqual(walked.roomCamera.position, atDoor.roomCamera.position)
  assert.notDeepEqual(walked.roomCamera.rotation, atDoor.roomCamera.rotation)
  assert.deepEqual(walked.r, atDoor.r)
  await click('[data-look=overview]')
  await change('new1', 'h', 71)
  await act('undo')
  assert.equal(await first('[data-editor=new1] [data-resize-value=h]').inputValue(), '66')
  console.log(
    'Read-only guards passed for furniture, desktop devices, size inputs, added items, keyboard, layer brush and undo. Cameras rotated and walked. Editing resumed.',
  )

  await page.reload()
  await first('body[data-ready=true]').waitFor({ state: 'attached' })
  await period('night')
  await click('#fullscreenToggle')
  await expectFull(true)
  const sizes = [
    [1481, 865],
    [1366, 768],
    [1280, 800],
    [1180, 750],
    [1091, 720],
    [1024, 768],
    [910, 620],
    [820, 1180],
    [768, 1024],
    [735, 410],
    [681, 390],
    [667, 375],
    [568, 320],
    [540, 320],
    [475, 815],
    [390, 844],
    [360, 780],
    [320, 640],
  ]
  for (const viewing of [false, true]) {
    if (viewing) await toggle(true)
    for (const workspace of ['room', 'desk']) {
      await click('[data-home=' + workspace + ']')
      for (const [w, h] of sizes) {
        await geometry(w, h)
        if (w === 667 && workspace === 'room')
          await capture(viewing ? 'landscape-viewer' : 'landscape-edit')
        if (w === 390 && workspace === 'room') await capture(viewing ? 'mobile-viewer' : 'mobile-edit')
      }
    }
  }
  await click('[data-home=room]')
  await geometry(390, 844)
  await period('light')
  await click('#lampSwitch')
  await click('#fullscreenToggle')
  await expectFull(false)
  await toggle(false)
  const direct = new URL(url)
  direct.searchParams.set('mode', 'view')
  await page.goto(direct.href)
  await first('body[data-ready=true]').waitFor({ state: 'attached' })
  await expectViewer(true)
  await expectFull(false)
  await toggle(false)

  // The normal path above used the browser's real Fullscreen API. A blocked
  // request should instead offer a clearly named, reversible page-only view.
  await page.evaluate(() => {
    Object.defineProperty(document.documentElement, 'requestFullscreen', {
      configurable: true,
      value: () => Promise.reject(new DOMException('Fullscreen unavailable', 'NotAllowedError')),
    })
  })
  await click('#fullscreenToggle')
  await frames()
  assert.equal(await first('#fullscreenToggle').getAttribute('aria-label'), '退出铺满')
  assert.equal(await page.evaluate(() => !!document.fullscreenElement), false)
  assert.equal(await first('#houseSide').isVisible(), false)
  await toggle(true)
  await geometry(667, 375)
  await page.keyboard.press('Escape')
  await expectFull(false)
  await expectViewer(true)
  await toggle(false)
  assert.equal(await first('#houseSide').isVisible(), true)
  await geometry(568, 320)
  await click('[data-layer-op="toggle"]')
  await click('#layerSide [data-eye="mouse"]')
  assert.equal(await first('[data-alpha=mouse]').inputValue(), '0')
  await click('[data-layer-op="close"]')
  await act('undo')
  console.log(
    'Canvas backing store, controls and viewport bounds passed at ' +
      sizes.length +
      ' sizes in both workspaces and modes.',
  )
})
