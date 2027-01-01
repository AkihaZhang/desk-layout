import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { exercise, url } from './browser-helpers.mjs'
import { products } from './products.mjs'

// Compare the visible projection at low resolution. Minor differences in
// browser gradient dithering should neither pass a gesture nor fail a reset.
async function projection(canvas) {
  const png = await canvas.screenshot()
  return canvas.evaluate(async (_, data) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const c = document.createElement('canvas')
    c.width = 86
    c.height = 54
    const ctx = c.getContext('2d')
    ctx.drawImage(image, 0, 0, c.width, c.height)
    const pixels = ctx.getImageData(0, 0, c.width, c.height).data
    return Array.from(pixels.filter((_, i) => i % 4 === 1))
  }, png.toString('base64'))
}
function difference(a, b) {
  return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]), 0) / a.length
}

await exercise(
  async ({ page, first, click, frames, capture, search, download, change, ready, select, act }) => {
    const inspect = first('#productView')
    const canvas = first('.productStage canvas')
    const size = first('[data-product-size]')
    const outside = first('#view canvas')
    const kind = first('[data-hselect="newKind"]')
    const dim = axis => first('[data-add-dim="' + axis + '"]')
    const restored = async () => {
      await outside.waitFor()
      await frames()
      assert.equal(await inspect.isVisible(), false)
      assert.equal(await page.locator('#view canvas, .productStage canvas').count(), 1)
      const error = await outside.evaluate(el =>
        Math.abs(el.width / el.height - el.clientWidth / el.clientHeight),
      )
      assert.ok(error < 0.012, 'room projection ' + error)
    }
    await search('WIZ017')
    assert.equal(await kind.inputValue(), 'chargeStation')
    assert.equal(Number(await dim('d').inputValue()), 13.373)
    await click('[data-hact="sizeEntry"]')
    await dim('w').fill('18.19')
    await kind.selectOption('wallStrip')
    assert.equal(Number(await dim('d').inputValue()), 2.9)
    await kind.selectOption('chargeStation')
    assert.equal(await dim('w').inputValue(), '18.19')
    await click('[data-hact="resetEntry"]')
    assert.equal(await dim('w').inputValue(), '17.2')
    await dim('h').fill('0')
    await click('[data-hact="createSized"]')
    assert.equal(await dim('h').evaluate(el => el.validity.rangeUnderflow), true)
    assert.equal(await page.locator('[data-object^="new"]').count(), 0)
    await click('[data-hact="resetEntry"]')
    await click('[data-htab="add"]')
    await capture('catalog')
    const imgs = await page
      .locator('.productCard img')
      .evaluateAll(nodes => nodes.filter(el => el.naturalWidth > 0).length)
    assert.equal(imgs, 6)
    for (const [key, [label, w, d, h]] of Object.entries(products)) {
      await click('[data-preview-kind="' + key + '"]')
      await canvas.waitFor()
      await frames()
      assert.equal(await first('#productName').textContent(), label)
      const nominal = [w, d, h].map(v => Math.round(v * 1000) / 100).join(' × ')
      assert.ok((await size.textContent()).includes(nominal), key)
      await capture('detail-' + key)
      if (key === 'controller') {
        const before = await projection(canvas)
        const b = await canvas.boundingBox()
        await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.5)
        await page.mouse.down()
        await page.mouse.move(b.x + b.width * 0.88, b.y + b.height * 0.26, { steps: 9 })
        await page.mouse.up()
        await frames()
        const rotated = await projection(canvas)
        assert.ok(difference(before, rotated) > 2, 'Orbit changed the rendered image')
        await click('[data-product-zoom="1.25"]')
        await frames()
        const zoomed = await projection(canvas)
        assert.ok(difference(rotated, zoomed) > 2, 'Zoom changed the rendered image')
        await page.mouse.move(b.x + b.width * 0.4, b.y + b.height * 0.5)
        await page.mouse.down({ button: 'right' })
        await page.mouse.move(b.x + b.width * 0.55, b.y + b.height * 0.45, { steps: 6 })
        await page.mouse.up({ button: 'right' })
        await frames()
        assert.ok(difference(zoomed, await projection(canvas)) > 2, 'Pan changed the rendered image')
        await page.mouse.dblclick(b.x + b.width * 0.55, b.y + b.height * 0.45)
        await frames()
        assert.equal(await first('[data-product-angle="hero"]').getAttribute('aria-pressed'), 'true')
        assert.ok(
          difference(before, await projection(canvas)) < 0.2,
          'Reset restores the original projection',
        )
      }
      for (const angle of ['front', 'top', 'back']) {
        const sel = '[data-product-angle="' + angle + '"]'
        await click(sel)
        assert.equal(await first(sel).getAttribute('aria-pressed'), 'true')
        await frames()
      }
      if (key === 'cdPlayer') await capture('cd-ports')
      await page.keyboard.press('Escape')
      await restored()
    }
    console.log('All six product previews, actual orbit and zoom, front/back/top and Escape passed.')
    await click('[data-preview-kind="cdPlayer"]')
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [568, 320],
      [844, 390],
      [1440, 900],
    ]) {
      await page.setViewportSize({ width, height })
      await frames()
      const fit = await inspect.evaluate(dialog => {
        const canvas = dialog.querySelector('canvas')
        const { width, height } = canvas.getBoundingClientRect()
        return {
          height,
          overflow: dialog.scrollWidth - dialog.clientWidth,
          delta: Math.abs(canvas.width / canvas.height - width / height),
          clipped: [...dialog.querySelectorAll('button')].some(el => {
            const r = el.getBoundingClientRect()
            return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight
          }),
        }
      })
      assert.ok(
        fit.height > 110 && fit.delta < 0.02 && !fit.clipped && fit.overflow < 3,
        JSON.stringify({ width, height, fit }),
      )
      if (width === 320 || width === 568) await capture('preview-' + width)
    }
    await click('[data-product-add]')
    await restored()
    await change('new1', 'w', 15.55)
    await click('[data-hact="inspect"]')
    assert.match(await size.textContent(), /155\.5 × 144\.7 × 28\.7/)
    assert.equal(await first('[data-product-add]').isVisible(), false)
    await click('[data-product-close]')
    await restored()
    await click('[data-hact="duplicate"]')
    await change('new2', 'w', 16)
    await click('[data-eye="new2"]')
    await select('new1')
    assert.equal(await first('[data-editor="new1"] [data-resize-value="w"]').inputValue(), '15.55')
    await click('[data-htab="add"]')
    await click('[data-create="wallStrip"]')
    await first('[data-hselect="mount"]').selectOption('south')
    await change('new3', 'd', 3.14)
    const saved = await download('save', 'accessories-copy.html')
    await page.goto(pathToFileURL(saved).href)
    await ready()
    const room = await page.evaluate(() => JSON.parse(document.querySelector('#saved').textContent).r)
    assert.equal(room.o.new1.w, 15.55)
    assert.equal(room.o.new2.w, 16)
    assert.equal(room.alpha.new2, 0)
    assert.equal(room.alpha.new1 ?? 100, 100)
    assert.equal(room.o.new3.wall, 'south')
    assert.ok(Math.abs(room.o.new3.z + 1.57 - room.D) < 0.001)
    await select('new2')
    await click('[data-eye="new2"]')
    await click('[data-hact="inspect"]')
    assert.match(await size.textContent(), /160 × 144\.7 × 28\.7/)
    await click('[data-product-close]')
    await restored()
    await act('undo')
    await frames()
    const link = new URL(url)
    link.searchParams.set('product', 'controller')
    await page.goto(link.href)
    await canvas.waitFor()
    await frames()
    assert.match(await first('#productName').textContent(), /DualSense/)
    await capture('product-link')
    await click('[data-product-step="1"]')
    await frames()
    assert.equal(await first('#productName').textContent(), products.chargeDock[0])
    await page.keyboard.press('ArrowRight')
    assert.equal(await first('#productName').textContent(), products.cdPlayer[0])
    await click('[data-product-add]')
    await restored()
    assert.equal(await first('[data-editor="new1"]').isVisible(), true)
    assert.equal(await first('[data-hselect="kind"]').inputValue(), 'cdPlayer')
    link.searchParams.set('mode', 'view')
    await page.goto(link.href)
    await ready()
    assert.equal(await inspect.isVisible(), false)
    assert.equal(await page.locator('body.observing').count(), 1)
    console.log(
      'Manual entry, drafts, small-screen sizing, duplicate isolation, wall contact and offline reload passed.',
    )
  },
)
