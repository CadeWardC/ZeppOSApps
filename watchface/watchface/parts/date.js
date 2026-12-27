import * as hmUI from '@zos/ui'
import { digits, normalAndAod, numbered } from './common'

// "SAT 26 DEC": 84 px weekday, two 22 px digits, 84 px month.
const Y = 88

export function drawDate(dy) {
  const y = Y + dy
  const week = numbered('week', 1, 7)
  hmUI.createWidget(hmUI.widget.IMG_WEEK, {
    x: 91, y,
    week_en: week, week_tc: week, week_sc: week,
    show_level: normalAndAod(),
  })

  const day = digits('date')
  const month = numbered('month', 1, 12)
  hmUI.createWidget(hmUI.widget.IMG_DATE, {
    day_startX: 193, day_startY: y,
    day_en_array: day, day_sc_array: day, day_tc_array: day,
    day_align: hmUI.align.LEFT, day_space: 0, day_zero: 1, day_follow: 0,

    month_startX: 257, month_startY: y,
    month_en_array: month, month_sc_array: month, month_tc_array: month,
    month_is_character: true,
    show_level: normalAndAod(),
  })
}
