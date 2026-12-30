// Last night's sleep score. Zepp OS has no ready-made display for it, so this
// reads the sleep sensor, which the watch updates every 30 minutes.
import * as hmUI from '@zos/ui'
import { Sleep } from '@zos/sensor'
import { digits, keepFresh, normalOnly } from './common'

export function drawSleepScore(x, y, w) {
  const sleep = new Sleep()
  sleep.updateInfo()
  const unit = 'images/small/of100.png'
  const text = hmUI.createWidget(hmUI.widget.TEXT_IMG, {
    x, y, w, h: 32,
    text: '--',
    font_array: digits('small'),
    negative_image: 'images/small/minus.png',
    unit_en: unit, unit_sc: unit, unit_tc: unit,
    align_h: hmUI.align.CENTER_H,
    show_level: normalOnly(),
  })
  keepFresh(() => {
    const { score } = sleep.getInfo() || {}
    // "u" draws the unit picture ("/100") and "-" the minus sign.
    text.setProperty(hmUI.prop.TEXT, score > 0 ? `${Math.round(score)}u` : '--')
  })
}
