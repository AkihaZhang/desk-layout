import { chromium, webkit } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'

export const results = resolve(process.env.ROOM_RESULTS || 'test-results')
export const url = process.env.ROOM_URL || pathToFileURL(resolve('dist/index.html')).href

// The production document is tested without debug hooks. On macOS, prefer
// the locally installed hardware-accelerated browser for the motion benchmark.
export async function exercise(callback, { deviceScaleFactor = 1 } = {}) {
  const hardware = process.platform === 'darwin' && !process.env.CI
  const installed = hardware && existsSync('/Applications/Google Chrome.app')
  const useWebKit = process.env.ROOM_BROWSER === 'webkit'
  const browser = useWebKit
    ? await webkit.launch()
    : await chromium.launch({
        channel: process.env.ROOM_BROWSER || (installed ? 'chrome' : undefined),
        args: hardware
          ? ['--enable-gpu', '--use-angle=metal']
          : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
      })
  try {
    await mkdir(results, { recursive: true })
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
      deviceScaleFactor,
    })
    const errors = [],
      outside = []
    page.on('pageerror', e => errors.push(e.message))
    page.on('console', m => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', req => {
      if (/^https?:/.test(req.url()) && new URL(req.url()).origin !== new URL(url).origin)
        outside.push(req.url())
    })
    page.setDefaultTimeout(25000)
    const response = await page.goto(url, { waitUntil: 'load', timeout: 90000 })
    if (/^https?:/.test(url)) assert.ok(response?.ok(), String(response?.status()))
    const first = sel => page.locator(sel).first()
    const click = sel => first(sel).click()
    const act = name => click('[data-action="' + name + '"]:visible')
    const frames = () =>
      page.evaluate(
        () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      )
    const ready = async () => {
      await page
        .locator('body[data-ready="true"],#error:not([hidden])')
        .first()
        .waitFor({ state: 'attached' })
      assert.equal(await page.locator('body').getAttribute('data-ready'), 'true', errors.join('\n'))
      assert.equal(await page.locator('#view canvas').count(), 1)
      await frames()
    }
    const capture = async name => {
      await page.mouse.move(0, 0)
      await frames()
      const bytes = await page.screenshot({
        path: resolve(results, name + '.png'),
        animations: 'disabled',
        timeout: 60000,
      })
      assert.ok(bytes.length > 15000, 'empty rendering ' + name)
    }
    const search = async term => {
      const input = first('#featureSearch')
      await input.click()
      await input.fill(term)
      await first('#featureResults button').waitFor()
      await input.press('Enter')
      await frames()
    }
    const select = async k => {
      await first('[data-hselect="object"]').selectOption(k)
      await frames()
    }
    const number = async (selector, v) => {
      const el = first(selector)
      await el.fill(String(v))
      await el.press('Enter')
      await frames()
    }
    const change = (id, axis, n) =>
      number('[data-editor="' + id + '"]:visible [data-resize-value="' + axis + '"]', n)
    const reset = id => click('[data-editor="' + id + '"]:visible [data-reset-size]')
    const download = async (action, name) => {
      await act('exports')
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 100000 }), act(action)])
      const file = resolve(results, name)
      await dl.saveAs(file)
      assert.equal(await dl.failure(), null)
      await dl.delete()
      return file
    }
    await ready()
    console.log('Testing', url, useWebKit ? 'in WebKit' : 'in Chromium', browser.version())
    await callback({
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
      number,
      download,
    })
    assert.deepEqual(errors, [], 'Page errors: ' + errors.join('\n'))
    assert.deepEqual(outside, [], 'Unexpected external requests')
    console.log('Passed. No page/console errors or external asset requests.')
  } finally {
    await browser.close()
  }
}
