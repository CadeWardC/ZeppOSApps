// Three slots you fill from the watch: long-press the face, then Customise.
import * as hmUI from '@zos/ui'
import { digits, normalOnly, openOnTap } from './common'

const SLOT_W = 108
const SLOT_H = 88
const SLOT_Y = 396
const SLOT_X = [46, 162, 278]

const EMPTY = 100001 // our own type, so it must be 100000 or above

// Everything a slot can show. To offer something new, add a line here and an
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

function option(type, name, title) {
  return { type, preview: `images/preview/${name}.png`, title_en: title, title_sc: title, title_tc: title }
}

function drawSlot(choice, x) {
  const small = (name) => `images/small/${name}.png`
  hmUI.createWidget(hmUI.widget.IMG, {
    x: x + (SLOT_W - 36) / 2, y: SLOT_Y + 6,
    src: `images/icon/${choice.name}.png`,
    show_level: normalOnly(),
  })
  const params = {
    x, y: SLOT_Y + 48, w: SLOT_W, h: 32,
    type: choice.data,
    font_array: digits('small'),
    invalid_image: small('none'),
    align_h: hmUI.align.CENTER_H,
    show_level: normalOnly(),
  }
  if (choice.separator) params.dot_image = small(choice.separator)
  if (choice.unit) {
    params.unit_en = params.unit_sc = params.unit_tc = small(choice.unit)
  }
  hmUI.createWidget(hmUI.widget.TEXT_IMG, params)
  openOnTap(choice.data, x, SLOT_Y, SLOT_W, SLOT_H)
}

// Returns true if any slot is in use.
export function drawSlots() {
  const list = choices()
  const optional_types = [option(EMPTY, 'empty', 'Empty')].concat(
    list.map((c) => option(c.edit, c.name, c.title)),
  )

  let used = false
  SLOT_X.forEach((x, i) => {
    const group = hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_GROUP, {
      edit_id: 101 + i,
      x, y: SLOT_Y, w: SLOT_W, h: SLOT_H,
      select_image: 'images/edit/selected.png',
      un_select_image: 'images/edit/unselected.png',
      default_type: EMPTY,
      optional_types,
      count: optional_types.length,
      tips_BG: 'images/edit/tip.png',
      tips_x: 156 - x, // tips are placed relative to the slot
      tips_y: -44,
      tips_width: 120,
    })
    const chosen = group.getProperty(hmUI.prop.CURRENT_TYPE)
    const choice = list.find((c) => c.edit === chosen)
    if (choice) {
      used = true
      drawSlot(choice, x)
    }
  })

  // Dims the rest of the face while you're choosing.
  const mask = { x: 0, y: 0, w: 432, h: 514, show_level: hmUI.show_level.ONLY_EDIT }
  hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_MASK, { ...mask, src: 'images/edit/mask100.png' })
  hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_FG_MASK, { ...mask, src: 'images/edit/mask70.png' })
  return used
}
