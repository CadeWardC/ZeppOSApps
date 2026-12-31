// The list of timers, plus one-tap recent and quick timers.
import { createWidget, deleteWidget, widget, align, text_style, prop, setStatusBarVisible } from '@zos/ui'
import { push, replace } from '@zos/router'
import { showToast } from '@zos/interaction'
import {
  MAX_QUICK,
  MAX_TIMERS,
  formatEnd,
  formatRemaining,
  formatShort,
  isRunning,
  recentToShow,
  remaining,
  sortTimers,
} from '../lib/timers'
import {
  addQuick,
  addTimer,
  finishedTimers,
  load,
  loadQuick,
  loadRecent,
  pauseTimer,
  removeQuick,
  removeTimers,
  repairAlarms,
  resumeTimer,
  revision,
} from '../lib/store'
import { COLOR, W, is24Hour, warnIfNoAlarm } from '../lib/theme'

const COLUMNS = 3
const RECENT_SHOWN = 3 // one row

const MARGIN = 16
const CARD_W = W - MARGIN * 2
const CARD_H = 124
const GAP = 12
const CHIP_H = 84
const ICON = 72
const ICON_GAP = 14 // keeps pause and delete from being mixed up

Page({
  onInit() {
    // Start clean every time: the watch may reuse this page object.
    this.state = { widgets: [], rows: [], rev: -1, ticker: null, leaving: false }
    setStatusBarVisible(false)
    repairAlarms()
  },

  build() {
    this.tick()
    this.state.ticker = setInterval(() => this.tick(), 250)
  },

  onDestroy() {
    clearInterval(this.state.ticker)
  },

  tick() {
    const s = this.state
    if (s.leaving) return
    if (s.rev !== revision()) this.render()

    const now = Date.now()
    if (s.rows.some((row) => isRunning(row.timer) && row.timer.endAt <= now) && finishedTimers().length) {
      s.leaving = true
      replace({ url: 'page/ring' })
      return
    }
    s.rows.forEach((row) => this.updateRow(row, now))
  },

  add(type, options) {
    const w = createWidget(type, options)
    this.state.widgets.push(w)
    return w
  },

  render() {
    const s = this.state
    s.widgets.forEach((w) => deleteWidget(w))
    s.widgets = []
    s.rows = []
    s.rev = revision()

    this.add(widget.TEXT, {
      x: 0, y: 20, w: W, h: 48,
      text: 'Timers', text_size: 34, color: COLOR.text,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })

    let y = 84
    sortTimers(load()).forEach((t) => {
      this.renderRow(t, y)
      y += CARD_H + GAP
    })

    this.add(widget.BUTTON, {
      x: MARGIN, y, w: CARD_W, h: 84, radius: 42,
      text: 'New timer', text_size: 34, color: COLOR.onAccent,
      normal_color: COLOR.accent, press_color: COLOR.accentPress,
      click_func: () => {
        if (this.hasRoom()) push({ url: 'page/new' })
      },
    })
    y += 84 + 16

    const quick = loadQuick()
    const recent = recentToShow(loadRecent(), quick, RECENT_SHOWN)
    if (recent.length) {
      y = this.renderChips(y, 'Recent', 'hold to save', recent.map((ms) => this.timerChip(ms, () => {
        if (addQuick(ms)) showToast({ content: `${formatShort(ms)} saved` })
        else showToast({ content: `Limit is ${MAX_QUICK} quick timers` })
      })))
    }

    const chips = quick.map((ms) => this.timerChip(ms, () => {
      removeQuick(ms)
      showToast({ content: `${formatShort(ms)} removed` })
    }))
    if (quick.length < MAX_QUICK) {
      chips.push({
        text: '+ Add', color: COLOR.accent,
        click_func: () => push({ url: 'page/new', params: 'quick' }),
      })
    }
    y = this.renderChips(y, 'Quick timers', 'hold to remove', chips)

    // Lets the last row scroll clear of the screen's rounded corners.
    this.add(widget.TEXT, { x: 0, y, w: W, h: 64, text: '' })
  },

  // Tap to start a timer of this length, or hold for `onHold`.
  timerChip(ms, onHold) {
    const text = formatShort(ms)
    let held = false // letting go after a hold may also count as a tap
    return {
      text, color: COLOR.text,
      text_size: text.length > 7 ? 22 : 30, // room for "10:00:00"
      longpress_func: () => {
        if (held) return
        held = true
        onHold()
      },
      click_func: () => {
        if (!held && this.hasRoom()) warnIfNoAlarm(addTimer(ms))
      },
    }
  },

  // A heading and a grid of small buttons. Returns the y below them.
  renderChips(y, title, hint, chips) {
    this.add(widget.TEXT, {
      x: 0, y, w: W, h: 36,
      text: `${title} · ${hint}`, text_size: 24, color: COLOR.dim,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    })
    y += 36 + 10
    const w = (CARD_W - GAP * (COLUMNS - 1)) / COLUMNS
    chips.forEach((chip, i) => {
      this.add(widget.BUTTON, {
        x: Math.round(MARGIN + (i % COLUMNS) * (w + GAP)),
        y: y + Math.floor(i / COLUMNS) * (CHIP_H + GAP),
        w: Math.floor(w), h: CHIP_H, radius: 28, text_size: 30,
        normal_color: COLOR.card, press_color: COLOR.cardPress,
        ...chip,
      })
    })
    return y + Math.ceil(chips.length / COLUMNS) * (CHIP_H + GAP) + 4
  },

  hasRoom() {
    if (load().length < MAX_TIMERS) return true
    showToast({ content: `Limit is ${MAX_TIMERS} timers` })
    return false
  },

  renderRow(timer, y) {
    const running = isRunning(timer)
    const deleteX = MARGIN + CARD_W - ICON - 10
    const pauseX = deleteX - ICON_GAP - ICON
    const textW = pauseX - (MARGIN + 24) - 4
    const status = running ? `Ends ${formatEnd(timer.endAt, Date.now(), is24Hour())}` : 'Paused'

    this.add(widget.FILL_RECT, { x: MARGIN, y, w: CARD_W, h: CARD_H, radius: 28, color: COLOR.card })
    const time = this.add(widget.TEXT, {
      x: MARGIN + 24, y: y + 8, w: textW, h: 60,
      text: '', text_size: 50, color: running ? COLOR.text : COLOR.dim,
      align_h: align.LEFT, align_v: align.CENTER_V, text_style: text_style.NONE,
    })
    this.add(widget.TEXT, {
      x: MARGIN + 24, y: y + 66, w: textW, h: 34,
      text: status,
      text_size: status.length > 13 ? 21 : 25, // room for "Ends Tue 12:10 AM"
      color: running ? COLOR.accent : COLOR.dim,
      align_h: align.LEFT, align_v: align.CENTER_V, text_style: text_style.NONE,
    })

    const name = running ? 'pause' : 'play'
    this.add(widget.BUTTON, {
      x: pauseX, y: y + 18, w: ICON, h: ICON,
      normal_src: `${name}.png`, press_src: `${name}_press.png`,
      click_func: () => warnIfNoAlarm(running ? pauseTimer(timer.id) : resumeTimer(timer.id)),
    })
    this.add(widget.BUTTON, {
      x: deleteX, y: y + 18, w: ICON, h: ICON,
      normal_src: 'delete.png', press_src: 'delete_press.png',
      click_func: () => removeTimers([timer.id]),
    })

    const barW = CARD_W - 48
    const barY = y + CARD_H - 16
    this.add(widget.FILL_RECT, { x: MARGIN + 24, y: barY, w: barW, h: 6, radius: 3, color: COLOR.track })
    const bar = this.add(widget.FILL_RECT, {
      x: MARGIN + 24, y: barY, w: barW, h: 6, radius: 3, color: running ? COLOR.accent : COLOR.dim,
    })
    const row = { timer, time, bar, barW, barY, shown: '' }
    this.state.rows.push(row)
    this.updateRow(row, Date.now())
  },

  // Only touches the screen when the visible second changes.
  updateRow(row, now) {
    const left = remaining(row.timer, now)
    const text = formatRemaining(left)
    if (text === row.shown) return
    row.shown = text
    row.time.setProperty(prop.TEXT, text)
    row.bar.setProperty(prop.MORE, {
      x: MARGIN + 24, y: row.barY, h: 6,
      w: Math.max(6, Math.round(row.barW * Math.min(1, left / row.timer.duration))),
    })
  },
})
