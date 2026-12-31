import assert from 'node:assert/strict'
import { exercise } from './browser-helpers.mjs'

const kinds = {
  chargeDock: 'DS5 手柄充电座',
  cdPlayer: '桌面小型 CD 机',
  wallStrip: '挂墙式固定插排',
  deskRack: '桌面小型收纳架',
  chargeStation: '桌面充电站',
  controller: 'DS5 手柄',
}

await exercise(async ({ page, first, click, act, frames, capture, change, reset, number }) => {
  await click('[data-home="room"]')
  await click('[data-htab="add"]')
  await frames()
  assert.equal(
    await first('[data-hopt="library"][data-choice="digital"]').getAttribute('aria-pressed'),
    'true',
  )
  for (const [kind, name] of Object.entries(kinds)) {
    assert.equal(await first('[data-create="' + kind + '"] strong').textContent(), name)
  }

  // Create a model with explicit width, depth and height instead of its defaults.
  await first('[data-hselect="newKind"]').selectOption('cdPlayer')
  await frames()
  for (const [axis, value] of [
    ['w', '23.4'],
    ['d', '17.2'],
    ['h', '8.1'],
  ])
    await first('[data-add-dim="' + axis + '"]').fill(value)
  await click('[data-hact="createSized"]')
  await frames()
  assert.equal(await first('[data-editor="new1"]').isVisible(), true)
  for (const [axis, value] of [
    ['w', 23.4],
    ['d', 17.2],
    ['h', 8.1],
  ])
    assert.equal(
      Number(await first('[data-editor="new1"] [data-resize-value="' + axis + '"]').inputValue()),
      value,
    )
  assert.equal(await first('[data-hselect="mount"]').inputValue(), 'desk')
  await capture('accessory-manual-size')
  await act('undo')
  await frames()
  assert.equal(await page.locator('[data-editor="new1"]').count(), 0)

  // Add each model from the catalog and confirm its default placement.
  let id
  for (const kind of Object.keys(kinds)) {
    await click('[data-htab="add"]')
    await frames()
    await click('[data-create="' + kind + '"]')
    await frames()
    id = await first('[data-editor^="new"]').getAttribute('data-editor')
    if (kind === 'wallStrip') {
      assert.equal(await first('[data-hselect="mount"]').inputValue(), 'north')
      assert.equal(Number(await first('[data-hnum="o.y"]').inputValue()) > 76.5, true)
    } else assert.equal(await first('[data-hselect="mount"]').inputValue(), 'desk')
    if (kind === 'chargeDock') assert.equal(Number(await first('[data-hnum="o.a"]').inputValue()), 90)
    await capture('accessory-' + kind)
  }
  assert.equal(id, 'new6')
  assert.equal(await first('[data-hselect="object"]').inputValue(), 'new6')
  assert.equal(Number(await first('[data-editor="new6"] [data-resize-value="w"]').inputValue()), 16)

  // The existing per-object numeric editor also accepts manual values and resets them.
  await change('new6', 'w', 17.2)
  await change('new6', 'h', 7.1)
  assert.equal(Number(await first('[data-editor="new6"] [data-resize-value="w"]').inputValue()), 17.2)
  await reset('new6')
  assert.equal(Number(await first('[data-editor="new6"] [data-resize-value="w"]').inputValue()), 16)

  // Each catalog model is an independent object with its own layer control.
  const rows = await page
    .locator('[data-object]')
    .evaluateAll(els => els.map(el => [el.dataset.object, el.textContent.trim()]))
  for (const [index, name] of Object.values(kinds).entries()) {
    const key = 'new' + (Number(index) + 1)
    assert.equal(
      rows.some(
        ([id, text]) => id === key && text === name + ' · ' + String(index + 1).padStart(2, '0'),
      ),
      true,
      key,
    )
  }
  await page.locator('[data-layer-op="toggle"]').click()
  for (let i = 1; i <= 6; i++) {
    assert.equal(await page.locator('[data-alpha="new' + i + '"]').count(), 1)
    await click('#layerSide [data-eye="new' + i + '"]')
    assert.equal(await first('[data-alpha="new' + i + '"]').inputValue(), '0')
    await first('[data-alpha="new' + i + '"]').fill('100')
    await frames()
    await first('[data-alpha="new' + i + '"]').fill('35')
    await frames()
    assert.equal(await first('[data-alpha="new' + i + '"]').inputValue(), '35')
    await first('[data-alpha="new' + i + '"]').fill('100')
  }
  await page.locator('[data-layer-op="close"]').click()
  await first('[data-look="overview"]').click()
  await frames()
  await capture('accessories-overview')
  console.log('Manual dimensions, six catalog models, independent layers and reset passed.')
})
