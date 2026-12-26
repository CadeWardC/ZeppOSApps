// Keypad for a custom length, with a live preview of the finish time.
import { createWidget, widget, align, prop, setStatusBarVisible } from '@zos/ui'
import { back, replace } from '@zos/router'
import { showToast } from '@zos/interaction'
import { digitsToMs, digitsToParts, formatEnd } from '../lib/timers'
import { addTimer, finishedTimers } from '../lib/store'
import { COLOR, W, is24Hour, warnIfNoAlarm } from '../lib/theme'

const KEY_W = 118
const KEY_H = 74
const KEY_GAP = 8
const KEYS_X = (W - KEY_W * 3 - KEY_GAP * 2) / 2
const KEYS_Y = 154

Page({
  onInit() {
    // Start clean every time: the watch may reuse this page object.
    this.state = { digits: '', display: null, ends: null, ticker: null, leaving: false }
    setStatusBarVisible(false)
  },

  build() {
    const s = this.state
    s.display = createWidget(widget.TEXT, {
      x: 0, y: 34, w: W, h: 68,
      text: '', text_size: 52, color: COLOR.text,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })
    s.ends = createWidget(widget.TEXT, {
      x: 0, y: 104, w: W, h: 36,
      text: '', text_size: 27, color: COLOR.accent,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })

    ;['1', '2', '3', '4', '5', '6', '7', '8', '9'].forEach((d, i) => {
      this.key(i % 3, Math.floor(i / 3), { text: d, click_func: () => this.type(d) })
    })
    this.key(0, 3, {
      normal_src: 'erase.png', press_src: 'erase_press.png',
      click_func: () => this.set(s.digits.slice(0, -1)),
      longpress_func: () => this.set(''),
    })
    this.key(1, 3, { text: '0', click_func: () => this.type('0') })
    this.key(2, 3, {
      normal_src: 'start.png', press_src: 'start_press.png',
      click_func: () => this.start(),
    })

    this.refresh()
    s.ticker = setInterval(() => this.tick(), 1000)
  },

  onDestroy() {
    clearInterval(this.state.ticker)
  },

  key(col, row, options) {
    const look = options.normal_src
      ? {}
      : { radius: 24, text_size: 38, color: COLOR.text, normal_color: COLOR.card, press_color: COLOR.cardPress }
    createWidget(widget.BUTTON, {
      x: KEYS_X + col * (KEY_W + KEY_GAP),
      y: KEYS_Y + row * (KEY_H + KEY_GAP),
      w: KEY_W, h: KEY_H,
      ...look,
      ...options,
    })
  },

  type(d) {
    const { digits } = this.state
    if (digits.length >= 6 || (d === '0' && !digits)) return
    this.set(digits + d)
  },

  set(digits) {
    this.state.digits = digits
    this.refresh()
  },

  refresh() {
    const s = this.state
    const { h, m, s: sec } = digitsToParts(s.digits)
    const ms = digitsToMs(s.digits)
    const now = Date.now()
    s.display.setProperty(prop.TEXT, `${h}h ${m}m ${sec}s`)
    s.ends.setProperty(prop.TEXT, ms ? `Ends ${formatEnd(now + ms, now, is24Hour())}` : 'Enter a time')
  },

  tick() {
    if (this.state.leaving) return
    // Another timer may finish while this page is open.
    if (finishedTimers().length) {
      this.state.leaving = true
      replace({ url: 'page/ring' })
      return
    }
    this.refresh()
  },

  start() {
    const ms = digitsToMs(this.state.digits)
    if (this.state.leaving) return
    if (!ms) {
      showToast({ content: 'Enter a time first' })
      return
    }
    this.state.leaving = true
    warnIfNoAlarm(addTimer(ms))
    back()
  },
})
