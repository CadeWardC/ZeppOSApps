import { test } from 'node:test'
import assert from 'node:assert/strict'

process.env.TZ = 'America/New_York'
const T = await import('../timers-app/lib/timers.js')

const at = (...args) => new Date(...args).getTime()
const MIN = 60000

test('end time is on a whole second and matches the alarm', () => {
  const t = T.createTimer([], 5 * MIN, at(2026, 0, 5, 15, 40, 0, 250))
  assert.equal(t.endAt % 1000, 0)
  assert.equal(t.endAt, at(2026, 0, 5, 15, 45, 1))
})

test('pausing keeps the time left, and resuming moves the end time', () => {
  const now = at(2026, 0, 5, 12, 0)
  const t = T.createTimer([], 10 * MIN, now)
  T.pause(t, now + 4 * MIN)
  assert.equal(T.remaining(t, now + 60 * MIN), 6 * MIN)
  assert.equal(T.isFinished(t, now + 60 * MIN), false)
  T.resume(t, now + 60 * MIN)
  assert.equal(t.endAt, now + 66 * MIN)
})

test('ids stay unique after a removal', () => {
  const list = [{ id: 1 }, { id: 7 }]
  assert.equal(T.createTimer(list, MIN, 0).id, 8)
})

test('running timers sort soonest first, paused ones last', () => {
  const now = 0
  const [a, b, c] = [30, 5, 1].map((m, i) => ({ ...T.createTimer([], m * MIN, now), id: i }))
  T.pause(c, now)
  assert.deepEqual(T.sortTimers([c, a, b]).map((t) => t.id), [1, 0, 2])
})

test('finish time in 12 and 24 hour style', () => {
  const now = at(2026, 0, 5, 9, 0)
  assert.equal(T.formatEnd(at(2026, 0, 5, 15, 5), now, false), '3:05 PM')
  assert.equal(T.formatEnd(at(2026, 0, 5, 15, 5), now, true), '15:05')
  assert.equal(T.formatEnd(at(2026, 0, 5, 12, 0), now, false), '12:00 PM')
  assert.equal(T.formatEnd(at(2026, 0, 6, 0, 10), now, false), 'Tue 12:10 AM')
  assert.equal(T.formatEnd(at(2026, 0, 8, 7, 0), now, false), 'Thu 7:00 AM')
})

test('finish time is right across a clock change', () => {
  // US clocks go forward at 2:00 on 8 March 2026.
  const now = at(2026, 2, 8, 1, 30)
  assert.equal(T.formatEnd(now + 60 * MIN, now, false), '3:30 AM')
})

test('a new timer never shows more than its length', () => {
  const now = at(2026, 0, 5, 12, 0, 0, 250)
  const t = T.createTimer([], 60 * MIN, now)
  assert.equal(T.formatRemaining(T.remaining(t, now)), '1:00:00')
})

test('countdown text', () => {
  assert.equal(T.formatRemaining(5 * MIN), '5:00')
  assert.equal(T.formatRemaining(4 * MIN + 59001), '5:00')
  assert.equal(T.formatRemaining(61 * MIN + 1000), '1:01:01')
  assert.equal(T.formatRemaining(0), '0:00')
  assert.equal(T.formatDuration(90 * MIN), '1 hr 30 min')
  assert.equal(T.formatDuration(45000), '45 sec')
})

test('button labels stay short', () => {
  assert.deepEqual([45000, 5 * MIN, 60 * MIN, 90 * MIN, 90000].map(T.formatShort), ['45 sec', '5 min', '1 hr', '1:30:00', '1:30'])
})

test('recent list has no repeats and a limit', () => {
  let list = []
  for (let i = 1; i <= 30; i++) list = T.withRecent(list, i)
  list = T.withRecent(list, 25)
  assert.equal(list.length, 20)
  assert.deepEqual(list.slice(0, 3), [25, 30, 29])
  assert.deepEqual(T.recentToShow(list, [25, 29], 2), [30, 28])
})
