import * as hmUI from '@zos/ui'
import { digits, normalOnly, numbered } from './common'

const X = 158
const Y = 36

export function drawBattery(dy) {
  const y = Y + dy
  const type = hmUI.data_type.BATTERY
  // Ten pictures, from nearly empty to full.
  hmUI.createWidget(hmUI.widget.IMG_LEVEL, {
    x: X, y: y + 4,
    image_array: numbered('battery', 1, 10),
    image_length: 10,
    type,
    show_level: normalOnly(),
  })
  hmUI.createWidget(hmUI.widget.TEXT_IMG, {
    x: X + 54, y, w: 96, h: 32,
    font_array: digits('small'),
    type,
    unit_en: 'images/small/percent.png',
    unit_sc: 'images/small/percent.png',
    unit_tc: 'images/small/percent.png',
    invalid_image: 'images/small/none.png',
    align_h: hmUI.align.LEFT,
    show_level: normalOnly(),
  })
}
