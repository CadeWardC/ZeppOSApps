// Scroll wheels for a custom length, with a live preview of the finish time.
// Opened with params 'quick', it saves a quick timer instead of starting one.
import { createWidget, widget, align, prop, setStatusBarVisible } from '@zos/ui'
import { back, replace } from '@zos/router'
import { offDigitalCrown, onDigitalCrown, showToast } from '@zos/interaction'
import { formatEnd, partsToMs } from '../lib/timers'
import { addQuick, addTimer, finishedTimers } from '../lib/store'
import { COLOR, W, is24Hour, warnIfNoAlarm } from '../lib/theme'
import { ROW, createWheel } from '../lib/wheel'

const COLUMNS = [
  { unit: 'hr', count: 100, value: 0 },
  { unit: 'min', count: 60, value: 5 },
  { unit: 'sec', count: 60, value: 0 },
]
const COL_W = 118
const COL_GAP = 8
const COLS_X = (W - COL_W * 3 - COL_GAP * 2) / 2
const MIDDLE = 242
const WHEEL_H = 260
const CROWN_STEP = 15 // degrees of crown per number

Page({
  onInit(params) {
    // Start clean every time: the watch may reuse this page object.
    this.state = { quick: params === 'quick', wheels: [], focus: 1, turned: 0, ends: null, ticker: null, leaving: false }
    setStatusBarVisible(false)
  },

  build() {
    const s = this.state
    const top = MIDDLE - WHEEL_H / 2
    const bottom = MIDDLE + WHEEL_H / 2

    createWidget(widget.FILL_RECT, {
      x: COLS_X, y: MIDDLE - ROW / 2, w: W - COLS_X * 2, h: ROW, radius: 24, color: COLOR.card,
    })
    s.wheels = COLUMNS.map(({ count, value }, i) => createWheel({
      x: COLS_X + i * (COL_W + COL_GAP), w: COL_W,
      middle: MIDDLE, height: WHEEL_H, count, value,
      onFocus: () => {
        s.focus = i
        s.turned = 0
      },
      onChange: () => this.refresh(),
    }))
    // Hide the numbers that have scrolled past the top and bottom.
    createWidget(widget.FILL_RECT, { x: 0, y: 0, w: W, h: top, color: COLOR.bg })
    createWidget(widget.FILL_RECT, { x: 0, y: bottom, w: W, h: ROW + 40, color: COLOR.bg })

    s.ends = createWidget(widget.TEXT, {
      x: 0, y: 26, w: W, h: 46,
      text: '', text_size: 32, color: COLOR.accent,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })
    COLUMNS.forEach(({ unit }, i) => {
      createWidget(widget.TEXT, {
        x: COLS_X + i * (COL_W + COL_GAP), y: 76, w: COL_W, h: 32,
        text: unit, text_size: 25, color: COLOR.dim,
        align_h: align.CENTER_H, align_v: align.CENTER_V,
      })
    })
    s.wheels.forEach((wheel) => wheel.listen())

    createWidget(widget.BUTTON, {
      x: 72, y: 388, w: W - 144, h: 84, radius: 42,
      text: s.quick ? 'Save' : 'Start', text_size: 34, color: COLOR.onAccent,
      normal_color: COLOR.accent, press_color: COLOR.accentPress,
      click_func: () => this.done(),
    })

    onDigitalCrown({ callback: (key, degree) => this.crown(degree) })
    this.refresh()
    s.ticker = setInterval(() => this.tick(), 1000)
  },

  onDestroy() {
    clearInterval(this.state.ticker)
    this.state.wheels.forEach((wheel) => wheel.stop())
    offDigitalCrown()
  },

  // Turns the wheel that was touched last. Clockwise is negative, and counts up.
  crown(degree) {
    const s = this.state
    s.turned -= degree
    const steps = Math.trunc(s.turned / CROWN_STEP)
    if (!steps) return
    s.turned -= steps * CROWN_STEP
    s.wheels[s.focus].step(steps)
  },

  length() {
    return partsToMs(...this.state.wheels.map((wheel) => wheel.value()))
  },

  refresh() {
    const s = this.state
    if (!s.ends) return
    const ms = this.length()
    const now = Date.now()
    const ends = ms ? `Ends ${formatEnd(now + ms, now, is24Hour())}` : 'Set a time'
    s.ends.setProperty(prop.TEXT, s.quick ? 'New quick timer' : ends)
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

  done() {
    const s = this.state
    if (s.leaving) return
    const ms = this.length()
    if (!ms) {
      showToast({ content: 'Set a time first' })
      return
    }
    if (s.quick) {
      if (!addQuick(ms)) {
        showToast({ content: 'Already a quick timer' })
        return
      }
    } else {
      warnIfNoAlarm(addTimer(ms))
    }
    s.leaving = true
    back()
  },
})
