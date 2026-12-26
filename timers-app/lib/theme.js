import { getTimeFormat, TIME_FORMAT_24 } from '@zos/settings'
import { showToast } from '@zos/interaction'

export const W = 432
export const H = 514

export const COLOR = {
  bg: 0x000000,
  card: 0x1c1e22,
  cardPress: 0x34373d,
  text: 0xffffff,
  dim: 0xa3a8b0,
  accent: 0xffb020,
  accentPress: 0xc98400,
  onAccent: 0x1a1200,
  track: 0x3a3d44,
}

export function is24Hour() {
  return getTimeFormat() === TIME_FORMAT_24
}

export function warnIfNoAlarm(ok) {
  if (!ok) showToast({ content: 'Alarm not set. Keep the app open.' })
}
