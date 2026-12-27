import * as hmUI from '@zos/ui'
import { digits, normalOnly } from './common'

// Digit images are 90 px wide and the colon 36 px: 4 * 90 + 36 = 396.
const X = (432 - 396) / 2
const Y = 140

function clock(y, set, colon, show_level, extra) {
  hmUI.createWidget(hmUI.widget.IMG_TIME, {
    hour_zero: 1,
    hour_startX: X,
    hour_startY: y,
    hour_array: digits(set),
    hour_space: 0,
    hour_unit_sc: colon,
    hour_unit_tc: colon,
    hour_unit_en: colon,
    hour_align: hmUI.align.LEFT,
    minute_zero: 1,
    minute_array: digits(set),
    minute_space: 0,
    minute_align: hmUI.align.LEFT,
    minute_follow: 1,
    ...extra,
    show_level,
  })
}

export function drawTime(dy) {
  const y = Y + dy
  // AM / PM only appears when the watch is set to 12-hour time.
  const am = 'images/am.png'
  const pm = 'images/pm.png'
  clock(y, 'time', 'images/time/colon.png', normalOnly(), {
    am_x: 352, am_y: y - 48, am_sc_path: am, am_en_path: am,
    pm_x: 352, pm_y: y - 48, pm_sc_path: pm, pm_en_path: pm,
  })
  // Outlined digits in the same place keep the always-on display dim.
  clock(y, 'time_aod', 'images/time_aod/colon.png', hmUI.show_level.ONLY_AOD, {})
}
