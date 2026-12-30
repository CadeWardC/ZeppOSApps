// Last night's sleep score. Zepp OS has no ready-made display for it, so this
// reads the sleep sensor and refreshes each time the screen wakes.
import * as hmUI from '@zos/ui'
import { Sleep } from '@zos/sensor'
import { digits, normalOnly } from './common'

function read(sleep) {
  sleep.updateInfo()
  const { score } = sleep.getInfo() || {}
  // "u" draws the unit picture ("/100") and "-" the minus sign.
  return score > 0 ? `${Math.round(score)}u` : '--'
}

export function drawSleepScore(x, y, w) {
  const sleep = new Sleep()
  const unit = 'images/small/of100.png'
  const text = hmUI.createWidget(hmUI.widget.TEXT_IMG, {
    x, y, w, h: 32,
    text: read(sleep),
    font_array: digits('small'),
    negative_image: 'images/small/minus.png',
    unit_en: unit, unit_sc: unit, unit_tc: unit,
    align_h: hmUI.align.CENTER_H,
    show_level: normalOnly(),
  })
  hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, {
    resume_call: () => text.setProperty(hmUI.prop.TEXT, read(sleep)),
  })
}
