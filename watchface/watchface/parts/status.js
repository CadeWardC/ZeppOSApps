// Top row: battery on the left edge, heart rate on the right.
import * as hmUI from '@zos/ui'
import { level, number, numbered, openOnTap, picture } from './common'

const Y = 20

export function drawStatus() {
  const data = hmUI.data_type
  level(data.BATTERY, 54, Y + 4, numbered('battery', 1, 10))
  number(data.BATTERY, 108, Y, 84, { unit: 'percent' })

  number(data.HEART, 270, Y, 66, { align: hmUI.align.RIGHT })
  picture('images/icon/heart.png', 342, Y - 2)
  openOnTap(data.HEART, 264, Y - 6, 120, 44)
}
