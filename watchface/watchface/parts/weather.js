import * as hmUI from '@zos/ui'
import { digits, normalOnly, numbered, openOnTap } from './common'

const Y = 282

function temperature(type, set, x, y, w, h, align_h) {
  const degree = `images/${set}/degree.png`
  hmUI.createWidget(hmUI.widget.TEXT_IMG, {
    x, y, w, h,
    type,
    font_array: digits(set),
    negative_image: `images/${set}/minus.png`,
    // Celsius or Fahrenheit follows the watch's own setting.
    unit_en: degree, unit_sc: degree, unit_tc: degree,
    imperial_unit_en: degree, imperial_unit_sc: degree, imperial_unit_tc: degree,
    invalid_image: `images/${set}/none.png`, // before the phone has synced
    align_h,
    show_level: normalOnly(),
  })
}

function icon(src, x, y) {
  hmUI.createWidget(hmUI.widget.IMG, { x, y, src, show_level: normalOnly() })
}

export function drawWeather(dy) {
  const y = Y + dy
  const data = hmUI.data_type

  // One picture per weather type, in the order Zepp OS numbers them.
  hmUI.createWidget(hmUI.widget.IMG_LEVEL, {
    x: 66, y,
    image_array: numbered('weather', 0, 29),
    image_length: 29,
    type: data.WEATHER_CURRENT,
    show_level: normalOnly(),
  })
  temperature(data.WEATHER_CURRENT, 'temp', 150, y + 10, 120, 52, hmUI.align.LEFT)

  icon('images/high.png', 284, y + 6)
  temperature(data.WEATHER_HIGH, 'small', 306, y + 2, 80, 32, hmUI.align.LEFT)
  icon('images/low.png', 284, y + 42)
  temperature(data.WEATHER_LOW, 'small', 306, y + 38, 80, 32, hmUI.align.LEFT)

  openOnTap(data.WEATHER_CURRENT, 60, y, 312, 72)
}
