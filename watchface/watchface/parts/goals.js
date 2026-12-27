// Steps and calories, each with a bar that fills towards your daily goal.
import * as hmUI from '@zos/ui'
import { level, number, numbered, openOnTap, picture, tile } from './common'

const Y = 298
const TILE_W = 196
const TILE_H = 66

function goal(type, name, x) {
  tile(x, Y, TILE_W, TILE_H)
  picture(`images/icon/${name}.png`, x + 14, Y + 6)
  number(type, x + 62, Y + 7, 120)
  level(type, x + 14, Y + 47, numbered(`bar_${name}`, 0, 11))
  openOnTap(type, x, Y, TILE_W, TILE_H)
}

export function drawGoals() {
  goal(hmUI.data_type.STEP, 'steps', 16)
  goal(hmUI.data_type.CAL, 'calories', 220)
}
