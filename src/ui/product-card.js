import { icon } from './icons.js'
import catalog from '../model/accessories.json' with { type: 'json' }
import controller from '../assets/accessories/controller.webp'
import chargeDock from '../assets/accessories/chargeDock.webp'
import cdPlayer from '../assets/accessories/cdPlayer.webp'
import chargeStation from '../assets/accessories/chargeStation.webp'
import wallStrip from '../assets/accessories/wallStrip.webp'
import deskRack from '../assets/accessories/deskRack.webp'

const images = { controller, chargeDock, cdPlayer, chargeStation, wallStrip, deskRack }

export function productCard(kind) {
  const { label, model, mm } = catalog[kind]
  return `<article class="productCard">
    <button type="button" data-create="${kind}" aria-label="添加${label} · ${model}" title="添加${label} · ${mm.join(' × ')} mm">
      <img src="${images[kind]}" alt="" width="144" height="85"/>
      <strong>${label}</strong>
      <small>${model}</small>
    </button>
    <button class="productLens" type="button" data-preview-kind="${kind}" title="近看模型" aria-label="近看${label}">${icon('ScanEye')}</button>
  </article>`
}
