import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { exercise } from './browser-helpers.mjs'

// Only this test's disposable browser context is touched. Generate a real
// layout through the UI before replaying the old path and the old JSON file.
await exercise(async ({ page, click, change, frames, ready, first }) => {
  const [current, previous] = await page.evaluate(() => [
    'desk-layout-snapshots-3:' + location.pathname,
    'moyu-room-snapshots-3:' + location.pathname.replace(/^\/desk-layout\//, '/moyu-room/'),
  ])
  const count = () => first('#snapshotCount').textContent()
  const reload = async () => {
    await page.reload()
    await ready()
  }
  await change('seat', 'h', 48)
  await click('#shotCreate')
  assert.equal(await count(), '1')
  const legacy = await page.evaluate(
    ([key, old]) => {
      const data = localStorage.getItem(key)
      localStorage.setItem(old, data)
      localStorage.removeItem(key)
      return data
    },
    [current, previous],
  )
  assert.ok(legacy)
  await reload()
  assert.equal(await count(), '1')
  await click('#snapshotToggle')
  await click('[data-shot=go]')
  await frames()
  assert.equal(Number(await first('[data-editor=seat] [data-resize-value=h]').inputValue()), 48)
  await click('#snapshotToggle')
  await click('[data-shot=drop]')
  await click('[data-shot=remove]')
  assert.equal(await count(), '0')
  await reload()
  assert.equal(await count(), '0', 'deleting all migrated snapshots should be permanent')
  assert.equal(await page.evaluate(k => localStorage.getItem(k), previous), legacy)
  const json = JSON.stringify({ format: 'moyu-room-layouts/1', bookmarks: JSON.parse(legacy) })
  await first('#snapshotInput').setInputFiles({
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  })
  await first('#savedList .savedRow').waitFor()
  const [download] = await Promise.all([page.waitForEvent('download'), click('[data-shot=download]')])
  assert.match(download.suggestedFilename(), /^桌面布局规划-布局快照/)
  const file = JSON.parse(await readFile(await download.path(), 'utf8'))
  assert.equal(file.format, 'desk-layout/snapshots-1')
  assert.equal(file.bookmarks.length, 1)
  assert.equal(file.bookmarks[0].state.r.o.seat.h, 48)
  assert.equal(file.bookmarks[0].id, JSON.parse(legacy)[0].id)
  await download.delete()
  console.log(
    'Migrated old-path bookmarks, retained originals and intentional deletions. Restored a legacy JSON snapshot and exported the new format.',
  )
})
