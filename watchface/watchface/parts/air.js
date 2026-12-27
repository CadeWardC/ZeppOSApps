// Tile with humidity and UV index, beside the two you can change.
import * as hmUI from '@zos/ui'
import { number, openOnTap, picture, tile } from './common'

const X = 16
const Y = 358

export function drawAir() {
  const data = hmUI.data_type
  tile(X, Y, 128, 78)
  picture('images/humidity.png', X + 12, Y + 9)
  number(data.HUMIDITY, X + 44, Y + 6, 82, { unit: 'percent' })
  picture('images/uv.png', X + 12, Y + 43)
  number(data.UVI, X + 44, Y + 40, 82)
  openOnTap(data.HUMIDITY, X, Y, 128, 78)
}
