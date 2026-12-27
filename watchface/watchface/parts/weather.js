// Conditions, temperature, high and low, humidity and UV index.
import * as hmUI from '@zos/ui'
import { level, number, numbered, openOnTap, picture } from './common'

const Y = 218

export function drawWeather() {
  const data = hmUI.data_type

  // One picture per weather type, in the order Zepp OS numbers them.
  level(data.WEATHER_CURRENT, 16, Y, numbered('weather', 0, 29))
  // Celsius or Fahrenheit follows the watch's own setting.
  number(data.WEATHER_CURRENT, 92, Y + 10, 118, { set: 'temp', h: 52, unit: 'degree' })

  picture('images/high.png', 212, Y + 6)
  number(data.WEATHER_HIGH, 232, Y + 2, 68, { unit: 'degree' })
  picture('images/low.png', 212, Y + 42)
  number(data.WEATHER_LOW, 232, Y + 38, 68, { unit: 'degree' })

  picture('images/humidity.png', 306, Y + 5)
  number(data.HUMIDITY, 336, Y + 2, 82, { unit: 'percent' })
  picture('images/uv.png', 306, Y + 41)
  number(data.UVI, 336, Y + 38, 82)

  openOnTap(data.WEATHER_CURRENT, 16, Y, 400, 72)
}
