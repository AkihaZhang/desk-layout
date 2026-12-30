// The wall clock belongs to the viewer's device. These are preview periods,
// not astronomical sunset estimates. No location permission is needed.
export const periods = { auto: '跟随本地时间', light: '白天', dusk: '黄昏', night: '夜间' }
export function localPeriod(now = new Date()) {
  const hour = now.getHours()
  return hour < 6 || hour >= 19 ? 'night' : hour === 18 ? 'dusk' : 'light'
}
// Older snapshots stored only the rendered values. Keep the atmosphere they
// saved. For new snapshots an automatic mode always resolves at restore time.
export function resolveLight(r, now = new Date()) {
  if (!Object.hasOwn(periods, r.dayMode)) r.dayMode = Object.hasOwn(periods, r.time) ? r.time : 'auto'
  if (!['auto', 'on', 'off'].includes(r.lampMode))
    r.lampMode = typeof r.lightOn === 'boolean' ? (r.lightOn ? 'on' : 'off') : 'auto'
  const time = r.dayMode === 'auto' ? localPeriod(now) : r.dayMode
  const on = r.lampMode === 'auto' ? time === 'night' : r.lampMode === 'on'
  const changed = r.time !== time || r.lightOn !== on
  r.time = time
  r.lightOn = on
  return changed
}
export function setLight(r, key, value, now = new Date()) {
  if (key === 'time' && Object.hasOwn(periods, value)) r.dayMode = value
  else if (key === 'lampMode' && ['on', 'off', 'auto'].includes(value)) r.lampMode = value
  else if (key === 'lightOn') r.lampMode = value ? 'on' : 'off'
  return resolveLight(r, now)
}
