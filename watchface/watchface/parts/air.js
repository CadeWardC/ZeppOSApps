// Tile with wind and UV index, beside the two you can change.
import * as hmUI from '@zos/ui'
import { number, openOnTap, picture, tile } from './common'

const X = 16
const Y = 358

export function drawAir() {
  const data = hmUI.data_type
  tile(X, Y, 128, 78)

  picture('images/wind.png', X + 12, Y + 9)
  if (data.WIND_SPEED !== undefined) {
    number(data.WIND_SPEED, X + 44, Y + 6, 82, { unit: 'kmh', imperialUnit: 'mph' })
  } else {
    number(data.WIND, X + 44, Y + 6, 82) // older firmware: wind force, 0 to 12
  }

  picture('images/uv.png', X + 12, Y + 43)
  number(data.UVI, X + 44, Y + 40, 82)
  openOnTap(data.WEATHER_CURRENT, X, Y, 128, 78)
}
