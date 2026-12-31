// A column of numbers you scroll with a finger.
// Positions are measured in rows: 4.5 is halfway between 4 and 5.
import { createWidget, widget, align, event, prop } from '@zos/ui'
import { COLOR } from './theme'

export const ROW = 60
const REACH = 3 // rows drawn on each side of the middle one
const FRAME = 33
const TAP = 8 // px a finger may wander and still count as a tap
const GLIDE = 180 // ms of extra travel, at the speed the finger let go

const wrap = (n, count) => ((n % count) + count) % count

export function createWheel({ x, w, middle, height, count, value, onFocus, onChange }) {
  let pos = value
  let shown = value
  let finger = null
  let spin = null
  const rows = []

  for (let i = -REACH; i <= REACH; i++) {
    rows.push(createWidget(widget.TEXT, {
      x, y: 0, w, h: ROW,
      text: '', text_size: 46, color: COLOR.dim,
      align_h: align.CENTER_H, align_v: align.CENTER_V,
    }))
  }

  function draw() {
    const near = Math.round(pos)
    rows.forEach((row, i) => {
      const n = near + i - REACH
      const v = wrap(n, count)
      row.setProperty(prop.MORE, {
        x, w, h: ROW,
        y: Math.round(middle - ROW / 2 + (n - pos) * ROW),
        text: v < 10 ? '0' + v : '' + v,
        color: n === near ? COLOR.text : COLOR.dim,
      })
    })
    const v = wrap(near, count)
    if (v !== shown) {
      shown = v
      onChange()
    }
  }

  function stop() {
    clearInterval(spin)
    spin = null
  }

  // Glides to a whole row, so the wheel never rests between two numbers.
  function glideTo(target) {
    stop()
    spin = setInterval(() => {
      pos += (target - pos) * 0.3
      if (Math.abs(target - pos) < 0.02) {
        pos = wrap(target, count)
        stop()
      }
      draw()
    }, FRAME)
  }

  function down(info) {
    stop()
    onFocus()
    finger = { startY: info.y, startPos: pos, y: info.y, at: Date.now(), speed: 0, moved: false }
  }

  function move(info) {
    if (!finger) return
    const now = Date.now()
    if (Math.abs(info.y - finger.startY) > TAP) finger.moved = true
    if (now > finger.at) {
      finger.speed = (finger.y - info.y) / ROW / (now - finger.at)
      finger.y = info.y
      finger.at = now
    }
    if (!finger.moved) return
    pos = finger.startPos + (finger.startY - info.y) / ROW
    draw()
  }

  function up() {
    if (!finger) return
    const f = finger
    finger = null
    if (!f.moved) {
      // A tap on a number above or below the middle picks that number.
      glideTo(Math.round(pos) + Math.round((f.startY - middle) / ROW))
      return
    }
    const held = Date.now() - f.at > 100 // the finger stopped before letting go
    glideTo(Math.round(pos + (held ? 0 : f.speed * GLIDE)))
  }

  draw()

  return {
    // Call after anything that should cover the numbers: the top widget gets the touches.
    listen() {
      const touch = createWidget(widget.TEXT, { x, y: middle - height / 2, w, h: height, text: '' })
      touch.addEventListener(event.CLICK_DOWN, down)
      touch.addEventListener(event.MOVE, move)
      touch.addEventListener(event.CLICK_UP, up)
      touch.addEventListener(event.MOVE_OUT, up)
    },
    step(n) {
      stop()
      pos = wrap(Math.round(pos) + n, count)
      draw()
    },
    value: () => shown,
    stop,
  }
}
