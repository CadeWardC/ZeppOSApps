import * as hmUI from '@zos/ui'
// A set of digit images, 0-9, such as images/small/0.png.
export function digits(set) {
  return Array.from({ length: 10 }, (_, i) => `images/${set}/${i}.png`)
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

// Invisible tap area that opens the watch's own app for this kind of data.
export function openOnTap(type, x, y, w, h) {
  hmUI.createWidget(hmUI.widget.IMG_CLICK, {
    x, y, w, h,
    src: 'images/tap.png',
    type,
    show_level: normalOnly(),
  })
}
