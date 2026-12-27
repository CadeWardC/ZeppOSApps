// Top row: battery and heart rate.
import * as hmUI from '@zos/ui'
import { level, number, numbered, openOnTap, picture } from './common'

const Y = 20

export function drawStatus() {
  const data = hmUI.data_type
  level(data.BATTERY, 92, Y + 4, numbered('battery', 1, 10))
  number(data.BATTERY, 146, Y, 84, { unit: 'percent' })

  picture('images/icon/heart.png', 252, Y - 2)
  number(data.HEART, 294, Y, 60)
  openOnTap(data.HEART, 244, Y - 6, 110, 44)
}
