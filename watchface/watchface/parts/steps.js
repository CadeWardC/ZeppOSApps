// Steps, with a bar that fills towards your daily goal.
import * as hmUI from '@zos/ui'
import { level, number, numbered, openOnTap, picture, tile } from './common'

const X = 16
const Y = 298
const TILE_W = 400
const TILE_H = 52

export function drawSteps() {
  const type = hmUI.data_type.STEP
  tile(X, Y, TILE_W, TILE_H)
  picture('images/icon/steps.png', X + 18, Y + 8)
  number(type, X + 64, Y + 10, 100)
  level(type, X + 174, Y + 20, numbered('bar_steps', 0, 11))
  openOnTap(type, X, Y, TILE_W, TILE_H)
}
