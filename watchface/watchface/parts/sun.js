// Whichever comes next: sunrise or sunset.
//
// The watch's own "next" reading (SUN_CURRENT) is reported to stay on today's
// sunset after it has passed. So both times are drawn in the same spot, and
// only the one that comes next is visible.
import * as hmUI from '@zos/ui'
import * as sensors from '@zos/sensor'
import { keepFresh, number, picture } from './common'

// Only decides when to switch if the watch has no weather data yet.
const USUAL = { rise: 6 * 60 + 30, set: 18 * 60 + 30 }

const minutes = (t) => t.hour * 60 + t.minute

function sunTimes() {
  try {
    const weather = new sensors.Weather()
    const forecast = weather.getForecastWeather ? weather.getForecastWeather() : weather.getForecast()
    const today = forecast.tideData.data[0]
    return { rise: minutes(today.sunrise), set: minutes(today.sunset) }
  } catch (e) {
    return USUAL
  }
}

export function drawSun(x, y, w) {
  const data = hmUI.data_type
  const event = (name, type) => [
    picture(`images/icon/${name}.png`, x + (w - 36) / 2, y - 36),
    number(type, x, y, w, { align: hmUI.align.CENTER_H, separator: 'colon' }),
  ]
  const sunrise = event('sunrise', data.SUN_RISE)
  const sunset = event('sunset', data.SUN_SET)
  const show = (widgets, visible) => widgets.forEach((item) => item.setProperty(hmUI.prop.VISIBLE, visible))

  const time = new sensors.Time()
  keepFresh(() => {
    const now = time.getHours() * 60 + time.getMinutes()
    const { rise, set } = sunTimes()
    const daytime = now >= rise && now < set
    show(sunrise, !daytime)
    show(sunset, daytime)
  })
}
