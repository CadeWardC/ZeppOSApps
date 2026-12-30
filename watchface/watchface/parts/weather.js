// Conditions, temperature, and today's high and low.
// The space to its right belongs to a tile in slots.js.
import * as hmUI from '@zos/ui'
import { level, number, numbered, openOnTap, picture } from './common'

const Y = 216

export function drawWeather() {
  const data = hmUI.data_type

  // One picture per weather type, in the order Zepp OS numbers them.
  level(data.WEATHER_CURRENT, 12, Y, numbered('weather', 0, 29))
  // Celsius or Fahrenheit follows the watch's own setting.
  number(data.WEATHER_CURRENT, 88, Y + 10, 118, { set: 'temp', h: 52, unit: 'degree' })

  picture('images/high.png', 200, Y + 6)
  number(data.WEATHER_HIGH, 219, Y + 2, 68, { unit: 'degree' })
  picture('images/low.png', 200, Y + 42)
  number(data.WEATHER_LOW, 219, Y + 38, 68, { unit: 'degree' })

  openOnTap(data.WEATHER_CURRENT, 12, Y, 268, 72)
}
