// Three tiles you can change from the watch: long-press the face, tap the pencil.
import * as hmUI from '@zos/ui'
import { number, openOnTap, picture, tile } from './common'

const SLOT_W = 128
const SLOT_H = 72
const SLOT_Y = 370
const SLOT_X = [16, 152, 288]

const EMPTY = 100001 // our own type, so it must be 100000 or above

// Everything a tile can show. To offer something new, add a line here and an
// icon with the same name in tools/make_assets.py.
// `unit` and `separator` name an image in images/small/.
function choices() {
  const edit = hmUI.edit_type
  const data = hmUI.data_type
  return [
    { name: 'steps', title: 'Steps', edit: edit.STEP, data: data.STEP },
    { name: 'heart', title: 'Heart rate', edit: edit.HEART, data: data.HEART },
    { name: 'calories', title: 'Calories', edit: edit.CAL, data: data.CAL },
    { name: 'distance', title: 'Distance', edit: edit.DISTANCE, data: data.DISTANCE, separator: 'dot' },
    { name: 'sleep', title: 'Sleep', edit: edit.SLEEP, data: data.SLEEP, separator: 'colon' },
    { name: 'stress', title: 'Stress', edit: edit.STRESS, data: data.STRESS },
    { name: 'oxygen', title: 'Blood oxygen', edit: edit.SPO2, data: data.SPO2, unit: 'percent' },
    { name: 'humidity', title: 'Humidity', edit: edit.HUMIDITY, data: data.HUMIDITY, unit: 'percent' },
    { name: 'uv', title: 'UV index', edit: edit.UVI, data: data.UVI },
    { name: 'sunrise', title: 'Sunrise', edit: edit.SUN_RISE, data: data.SUN_RISE, separator: 'colon' },
    { name: 'sunset', title: 'Sunset', edit: edit.SUN_SET, data: data.SUN_SET, separator: 'colon' },
    { name: 'alarm', title: 'Next alarm', edit: edit.ALARM_CLOCK, data: data.ALARM_CLOCK, separator: 'colon' },
  ].filter((c) => c.edit !== undefined && c.data !== undefined)
}

// What each tile shows until you change it.
const DEFAULTS = ['distance', 'sleep', 'sunrise']

function option(type, name, title) {
  return { type, preview: `images/preview/${name}.png`, title_en: title, title_sc: title, title_tc: title }
}

function drawSlot(choice, x) {
  tile(x, SLOT_Y, SLOT_W, SLOT_H)
  picture(`images/icon/${choice.name}.png`, x + (SLOT_W - 36) / 2, SLOT_Y + 3)
  number(choice.data, x, SLOT_Y + 37, SLOT_W, {
    align: hmUI.align.CENTER_H, unit: choice.unit, separator: choice.separator,
  })
  openOnTap(choice.data, x, SLOT_Y, SLOT_W, SLOT_H)
}

export function drawSlots() {
  const list = choices()
  const optional_types = list.map((c) => option(c.edit, c.name, c.title)).concat([option(EMPTY, 'empty', 'Empty')])

  SLOT_X.forEach((x, i) => {
    const group = hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_GROUP, {
      edit_id: 201 + i,
      x, y: SLOT_Y, w: SLOT_W, h: SLOT_H,
      select_image: 'images/edit/selected.png',
      un_select_image: 'images/edit/unselected.png',
      default_type: list.find((c) => c.name === DEFAULTS[i]).edit,
      optional_types,
      count: optional_types.length,
      tips_BG: 'images/edit/tip.png',
      tips_x: 156 - x, // tips are placed relative to the tile
      tips_y: -44,
      tips_width: 120,
    })
    const chosen = group.getProperty(hmUI.prop.CURRENT_TYPE)
    const choice = list.find((c) => c.edit === chosen)
    if (choice) drawSlot(choice, x)
  })

  // Dims the rest of the face while you're choosing.
  const mask = { x: 0, y: 0, w: 432, h: 514, show_level: hmUI.show_level.ONLY_EDIT }
  hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_MASK, { ...mask, src: 'images/edit/mask100.png' })
  hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_FG_MASK, { ...mask, src: 'images/edit/mask70.png' })
}
