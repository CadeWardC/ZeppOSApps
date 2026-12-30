// Three tiles you can change from the watch: long-press the face, tap the pencil.
import * as hmUI from '@zos/ui'
import { number, openOnTap, picture, tile } from './common'
import { drawSleepScore } from './sleep-score'
import { drawSun } from './sun'

const SLOT_W = 128
const SLOT_H = 78

// `show` is what a tile holds until you change it. If the watch doesn't offer
// the first one, the next is used.
const SLOTS = [
  { id: 213, x: 288, y: 212, show: ['bio', 'stress'] }, // beside the weather
  { id: 212, x: 152, y: 358, show: ['sleepscore'] },
  { id: 214, x: 288, y: 358, show: ['sun'] },
]

// Types the watch has no edit name for. Our own must be 100000 or above.
const EMPTY = 100001
const SLEEP_SCORE = 100002
const READINESS = 100003
const HRV = 100004

// Everything a tile can show. To offer something new, add a line here and an
// icon with the same name in tools/make_assets.py.
// `unit` and `separator` name an image in images/small/. `draw` replaces the
// usual number for data the watch can't display by itself, and `ownIcon` means
// it draws the icon too.
function choices() {
  const edit = hmUI.edit_type
  const data = hmUI.data_type
  return [
    { name: 'sleepscore', title: 'Sleep score', edit: SLEEP_SCORE, data: data.SLEEP, draw: drawSleepScore },
    { name: 'bio', title: 'BioCharge', edit: edit.BIO_CHARGE, data: data.BIO_CHARGE },
    { name: 'readiness', title: 'Readiness', edit: READINESS, data: data.READINESS },
    { name: 'hrv', title: 'HRV', edit: HRV, data: data.HRV, unit: 'ms' },
    { name: 'pai', title: 'PAI', edit: edit.PAI_WEEKLY, data: data.PAI_WEEKLY },
    { name: 'steps', title: 'Steps', edit: edit.STEP, data: data.STEP },
    { name: 'heart', title: 'Heart rate', edit: edit.HEART, data: data.HEART },
    { name: 'calories', title: 'Calories', edit: edit.CAL, data: data.CAL },
    { name: 'distance', title: 'Distance', edit: edit.DISTANCE, data: data.DISTANCE, separator: 'dot' },
    { name: 'sleep', title: 'Sleep time', edit: edit.SLEEP, data: data.SLEEP, separator: 'hours', unit: 'minutes' },
    { name: 'stress', title: 'Stress', edit: edit.STRESS, data: data.STRESS },
    { name: 'oxygen', title: 'Blood oxygen', edit: edit.SPO2, data: data.SPO2, unit: 'percent' },
    { name: 'humidity', title: 'Humidity', edit: edit.HUMIDITY, data: data.HUMIDITY, unit: 'percent' },
    { name: 'uv', title: 'UV index', edit: edit.UVI, data: data.UVI },
    { name: 'sun', title: 'Sunrise / sunset', edit: edit.SUN, data: data.SUN_CURRENT, draw: drawSun, ownIcon: true },
    { name: 'sunrise', title: 'Sunrise', edit: edit.SUN_RISE, data: data.SUN_RISE, separator: 'colon' },
    { name: 'sunset', title: 'Sunset', edit: edit.SUN_SET, data: data.SUN_SET, separator: 'colon' },
    { name: 'alarm', title: 'Next alarm', edit: edit.ALARM_CLOCK, data: data.ALARM_CLOCK, separator: 'colon' },
  ].filter((c) => c.edit !== undefined && c.data !== undefined)
}

function option(type, name, title) {
  return { type, preview: `images/preview/${name}.png`, title_en: title, title_sc: title, title_tc: title }
}

function drawSlot(choice, { x, y }) {
  tile(x, y, SLOT_W, SLOT_H)
  if (!choice.ownIcon) picture(`images/icon/${choice.name}.png`, x + (SLOT_W - 36) / 2, y + 5)
  if (choice.draw) {
    choice.draw(x, y + 41, SLOT_W)
  } else {
    number(choice.data, x, y + 41, SLOT_W, {
      align: hmUI.align.CENTER_H, unit: choice.unit, separator: choice.separator,
    })
  }
  openOnTap(choice.data, x, y, SLOT_W, SLOT_H)
}

export function drawSlots() {
  const list = choices()
  const optional_types = list.map((c) => option(c.edit, c.name, c.title)).concat([option(EMPTY, 'empty', 'Empty')])

  SLOTS.forEach((slot) => {
    const first = slot.show.map((name) => list.find((c) => c.name === name)).find((c) => c)
    const group = hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_GROUP, {
      edit_id: slot.id,
      x: slot.x, y: slot.y, w: SLOT_W, h: SLOT_H,
      select_image: 'images/edit/selected.png',
      un_select_image: 'images/edit/unselected.png',
      default_type: first ? first.edit : EMPTY,
      optional_types,
      count: optional_types.length,
      tips_BG: 'images/edit/tip.png',
      tips_x: 156 - slot.x, // tips are placed relative to the tile
      tips_y: -44,
      tips_width: 120,
    })
    const chosen = group.getProperty(hmUI.prop.CURRENT_TYPE)
    const choice = list.find((c) => c.edit === chosen)
    if (!choice) return
    // One tile failing shouldn't take the others with it.
    try {
      drawSlot(choice, slot)
    } catch (e) {
      console.log(`could not draw ${choice.name}: ${e}`)
    }
  })

  // Dims the rest of the face while you're choosing.
  const mask = { x: 0, y: 0, w: 432, h: 514, show_level: hmUI.show_level.ONLY_EDIT }
  hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_MASK, { ...mask, src: 'images/edit/mask100.png' })
  hmUI.createWidget(hmUI.widget.WATCHFACE_EDIT_FG_MASK, { ...mask, src: 'images/edit/mask70.png' })
}
