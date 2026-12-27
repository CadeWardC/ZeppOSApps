// Big hours and minutes, with seconds and AM / PM in a narrow column beside them.
import * as hmUI from '@zos/ui'
import { digits, normalOnly } from './common'

// Digit images are 80 px wide and the colon 30 px: 4 * 80 + 30 = 350.
const X = 12
const Y = 104
const SIDE_X = X + 350 + 8

function clock(set, show_level, extra) {
  const colon = `images/${set}/colon.png`
  hmUI.createWidget(hmUI.widget.IMG_TIME, {
    hour_zero: 1,
    hour_startX: X,
    hour_startY: Y,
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

export function drawTime() {
  // AM / PM only appears when the watch is set to 12-hour time.
  const am = 'images/am.png'
  const pm = 'images/pm.png'
  clock('time', normalOnly(), {
    second_zero: 1,
    second_startX: SIDE_X,
    second_startY: Y + 58,
    second_array: digits('seconds'),
    second_space: 0,
    second_align: hmUI.align.LEFT,
    second_follow: 0,
    am_x: SIDE_X + 2, am_y: Y + 14, am_sc_path: am, am_en_path: am,
    pm_x: SIDE_X + 2, pm_y: Y + 14, pm_sc_path: pm, pm_en_path: pm,
  })
  // Outlined digits in the same place keep the always-on display dim.
  clock('time_aod', hmUI.show_level.ONLY_AOD, {})
}
