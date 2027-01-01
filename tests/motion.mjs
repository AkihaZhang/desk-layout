import assert from 'node:assert/strict'
import { products } from './products.mjs'
import { exercise } from './browser-helpers.mjs'

// Count real clears of the visible WebGL color buffer. Do not include the
// off-screen shadow map, MSAA resolve, 2D labels or empty animation ticks.
await exercise(
  async ({ page, click, frames }) => {
    await page.evaluate(() => {
      const { prototype: gl } = WebGL2RenderingContext
      const bind = gl.bindFramebuffer,
        clear = gl.clear
      const sample = (window.motionSample = { visible: [], offscreen: false })
      gl.bindFramebuffer = function (kind, target) {
        if (kind === this.DRAW_FRAMEBUFFER || kind === this.FRAMEBUFFER) sample.offscreen = !!target
        return bind.apply(this, arguments)
      }
      gl.clear = function (mask) {
        if (!sample.offscreen && mask & this.COLOR_BUFFER_BIT) sample.visible.push(performance.now())
        return clear.apply(this, arguments)
      }
    })
    if (process.env.WITH_GEAR === '1') {
      for (const kind of Object.keys(products)) {
        await click('[data-htab="add"]')
        await click('[data-create="' + kind + '"]')
        await frames()
      }
      console.log('Six accessories visible')
    }
    if (process.env.WITH_VIEWER === '1') await click('#viewToggle')
    await click('[data-look="frontDoor"]')
    await frames()
    for (const period of ['light', 'night']) {
      await click('#sceneTime')
      await click('[data-period="' + period + '"]')
      await frames()
      const box = await page.locator('#view canvas').boundingBox()
      const x = box.x + box.width * 0.5,
        y = box.y + box.height * 0.5
      await page.mouse.move(x, y)
      await page.mouse.down()
      const result = await page.evaluate(
        async ({ x, y }) => {
          const c = document.querySelector('#view canvas'),
            meter = document.querySelector('#fps')
          const gl = c.getContext('webgl2'),
            ext = gl.getExtension('WEBGL_debug_renderer_info')
          const renderer = ext
            ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
            : gl.getParameter(gl.RENDERER)
          const s = window.motionSample
          const key = (k, on) =>
            document.body.dispatchEvent(
              new KeyboardEvent(on ? 'keydown' : 'keyup', {
                key: k,
                code: 'Key' + k.toUpperCase(),
                bubbles: true,
              }),
            )
          const readings = new Set()
          let start = null,
            held = '',
            movingScale
          s.visible = []
          await new Promise(done => {
            function sample(t) {
              start ??= t
              const elapsed = t - start
              if (elapsed >= 7000) {
                done()
                return
              }
              const next = ['w', 's', 'd', 'a', 'q', 'e', 'w', 's'][Math.floor(elapsed / 875)]
              if (held !== next) {
                if (held) key(held, false)
                key(next, true)
                held = next
              }
              c.dispatchEvent(
                new PointerEvent('pointermove', {
                  isPrimary: true,
                  pointerType: 'mouse',
                  pointerId: 1,
                  buttons: 1,
                  clientX: x + 120 * Math.sin(elapsed * 0.0032),
                  clientY: y + 47 * Math.cos(elapsed * 0.004),
                  bubbles: true,
                }),
              )
              if (elapsed > 1200) readings.add(meter.textContent)
              movingScale = c.width / c.clientWidth
              requestAnimationFrame(sample)
            }
            requestAnimationFrame(sample)
          })
          const stamps = s.visible.slice()
          key(held, false)
          const wait = t => new Promise(resolve => setTimeout(resolve, t))
          await wait(500)
          const atRest = s.visible.length
          await wait(400)
          const delta = stamps
            .slice(1)
            .map((v, i) => v - stamps[i])
            .sort((a, b) => a - b)
          const pct = p => Math.round(delta[Math.floor(p * delta.length)] * 100) / 100
          return {
            renderer,
            frames: stamps.length,
            fps: Math.round(((stamps.length - 1) * 10000) / (stamps.at(-1) - stamps[0])) / 10,
            medianMs: pct(0.5),
            p95Ms: pct(0.95),
            idleFrames: s.visible.length - atRest,
            movingScale,
            restScale: c.width / c.clientWidth,
            nativeScale: Math.min(2, devicePixelRatio),
            readings: [...readings],
          }
        },
        { x, y },
      )
      await page.mouse.up()
      console.log(period, result)
      assert.ok(result.frames > 10)
      assert.ok(Math.abs(result.restScale - result.nativeScale) < 0.002)
      assert.equal(result.idleFrames, 0)
      if (process.env.MIN_FPS) assert.ok(result.fps >= Number(process.env.MIN_FPS))
    }
  },
  { deviceScaleFactor: 2 },
)
