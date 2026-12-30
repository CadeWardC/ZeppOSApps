import * as hmUI from '@zos/ui'
import { Time } from '@zos/sensor'

// A set of digit images, 0-9, such as images/small/0.png.
export function digits(set) {
  return numbered(set, 0, 10)
}

export function numbered(folder, from, count) {
  return Array.from({ length: count }, (_, i) => `images/${folder}/${from + i}.png`)
}

export function normalOnly() {
  return hmUI.show_level.ONLY_NORMAL
}

export function normalAndAod() {
  return hmUI.show_level.ONLY_NORMAL | hmUI.show_level.ONLY_AOD
}

export function picture(src, x, y) {
  return hmUI.createWidget(hmUI.widget.IMG, { x, y, src, show_level: normalOnly() })
}

// Dark rounded panel behind a group of numbers.
export function tile(x, y, w, h) {
  hmUI.createWidget(hmUI.widget.FILL_RECT, { x, y, w, h, radius: 20, color: 0x16181c, show_level: normalOnly() })
}

// A live number. The watch keeps it up to date by itself.
// `unit` and `separator` name an image in the same digit set.
export function number(type, x, y, w, { set = 'small', h = 32, align = hmUI.align.LEFT, unit, imperialUnit = unit, separator } = {}) {
  const image = (name) => `images/${set}/${name}.png`
  const params = {
    x, y, w, h, type,
    font_array: digits(set),
    negative_image: image('minus'),
    invalid_image: image('none'), // shown when there is no reading yet
    align_h: align,
    show_level: normalOnly(),
  }
  if (separator) params.dot_image = image(separator)
  if (unit) {
    ;['en', 'sc', 'tc'].forEach((lang) => {
      params[`unit_${lang}`] = image(unit)
      params[`imperial_unit_${lang}`] = image(imperialUnit)
    })
  }
  return hmUI.createWidget(hmUI.widget.TEXT_IMG, params)
}

// Shows one picture from a list, chosen by the watch from live data.
export function level(type, x, y, images) {
  hmUI.createWidget(hmUI.widget.IMG_LEVEL, {
    x, y, type,
    image_array: images,
    image_length: images.length,
    show_level: normalOnly(),
  })
}

// Runs `update` now, every minute, and when you come back to the face. Only
// needed for things the watch doesn't refresh by itself.
export function keepFresh(update) {
  update()
  new Time().onPerMinute(update)
  hmUI.createWidget(hmUI.widget.WIDGET_DELEGATE, { resume_call: update })
}

// Invisible tap area that opens the watch's own app for this kind of data.
export function openOnTap(type, x, y, w, h) {
  hmUI.createWidget(hmUI.widget.IMG_CLICK, { x, y, w, h, type, src: 'images/tap.png', show_level: normalOnly() })
}
