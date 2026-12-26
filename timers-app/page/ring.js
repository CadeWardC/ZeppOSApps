// Shown when a timer finishes. The system alarm opens this page directly, even
// if the app was closed, so it works out what finished from the saved timers.
import { createWidget, deleteWidget, widget, align, text_style, setStatusBarVisible } from '@zos/ui'
import { home, replace } from '@zos/router'
import { SystemSounds, Vibrator, VIBRATOR_SCENE_STRONG_REMINDER } from '@zos/sensor'
import { pauseDropWristScreenOff, pausePalmScreenOff, resetDropWristScreenOff, resetPalmScreenOff, setPageBrightTime } from '@zos/display'
import { formatClock, formatDuration } from '../lib/timers'
import { finishedTimers, load, removeTimers, restartTimer } from '../lib/store'
import { COLOR, W, is24Hour, warnIfNoAlarm } from '../lib/theme'

const RING_FOR = 60000 // stop buzzing after a minute to save battery
const BUZZ_EVERY = 2000

Page({
  onInit() {
    // Start clean every time: the watch may reuse this page object.
    this.state = { widgets: [], ids: '', ticker: null, buzzes: 0, vibrator: null, sounds: null }
    setStatusBarVisible(false)
    setPageBrightTime({ brightTime: RING_FOR })
    pauseDropWristScreenOff({ duration: RING_FOR })
    pausePalmScreenOff({ duration: RING_FOR })
    this.state.vibrator = new Vibrator()
    try {
      this.state.sounds = new SystemSounds()
    } catch (e) {
      console.log('no system sounds: ' + e)
    }
  },

  build() {
    this.tick()
    // Buzzing is re-triggered in short bursts, so it can never get stuck on.
    this.state.ticker = setInterval(() => this.tick(), BUZZ_EVERY)
  },

  onDestroy() {
    clearInterval(this.state.ticker)
    this.quiet()
    resetDropWristScreenOff()
    resetPalmScreenOff()
  },

  tick() {
    const done = finishedTimers().sort((a, b) => b.endAt - a.endAt)
    if (!done.length) {
      this.leave()
      return
    }
    // Redraw if another timer finishes while this one is still ringing.
    const ids = done.map((t) => t.id).join()
    if (ids !== this.state.ids) {
      this.state.ids = ids
      this.render(done)
    }
    if (Date.now() - done[0].endAt < RING_FOR) this.buzz()
    else this.quiet()
  },

  buzz() {
    const { vibrator, sounds } = this.state
    vibrator.start({ mode: VIBRATOR_SCENE_STRONG_REMINDER })
    if (sounds && this.state.buzzes % 2 === 0 && sounds.getEnabled()) {
      sounds.start(sounds.getSourceType().ALARM, 0)
    }
    this.state.buzzes += 1
  },

  quiet() {
    const { vibrator, sounds } = this.state
    if (vibrator) vibrator.stop()
    if (sounds) sounds.stop()
  },

  leave() {
    clearInterval(this.state.ticker)
    this.quiet()
    if (load().length) replace({ url: 'page/index' })
    else home()
  },

  add(type, options) {
    this.state.widgets.push(createWidget(type, options))
  },

  label(y, h, text, text_size, color) {
    this.add(widget.TEXT, {
      x: 24, y, w: W - 48, h, text, text_size, color,
      align_h: align.CENTER_H, align_v: align.CENTER_V, text_style: text_style.ELLIPSIS,
    })
  },

  render(done) {
    this.state.widgets.forEach((w) => deleteWidget(w))
    this.state.widgets = []
    const ids = done.map((t) => t.id)
    const one = done.length === 1

    this.add(widget.IMG, { x: (W - 96) / 2, y: 36, src: 'bell.png' })
    this.label(142, 56, one ? "Time's up" : `${done.length} timers done`, 44, COLOR.text)
    if (one) {
      this.label(200, 40, `${formatDuration(done[0].duration)} timer`, 30, COLOR.dim)
      this.label(240, 40, `Finished ${formatClock(done[0].endAt, is24Hour())}`, 30, COLOR.accent)
    } else {
      done.slice(0, 2).forEach((t, i) => {
        this.label(200 + i * 40, 40, `${formatDuration(t.duration)} at ${formatClock(t.endAt, is24Hour())}`, 28, COLOR.accent)
      })
    }

    this.add(widget.BUTTON, {
      x: 32, y: 300, w: W - 64, h: 88, radius: 44,
      text: 'Stop', text_size: 38, color: COLOR.onAccent,
      normal_color: COLOR.accent, press_color: COLOR.accentPress,
      click_func: () => {
        removeTimers(ids)
        this.leave()
      },
    })
    this.add(widget.BUTTON, {
      x: 72, y: 400, w: W - 144, h: 76, radius: 38,
      text: 'Repeat', text_size: 32, color: COLOR.text,
      normal_color: COLOR.card, press_color: COLOR.cardPress,
      click_func: () => {
        warnIfNoAlarm(ids.map((id) => restartTimer(id)).every((ok) => ok))
        this.leave()
      },
    })
  },
})
