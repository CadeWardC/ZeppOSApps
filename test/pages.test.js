import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'

process.env.TZ = 'America/New_York'
const { watch, reset, openPage, openFace, texts, tap, hold, wheel } = await import('./watch.js')

const START = new Date(2026, 0, 5, 15, 40, 0).getTime()
let page

beforeEach(() => {
  reset()
  mock.timers.enable({ apis: ['Date', 'setInterval'], now: START })
})
afterEach(() => {
  page?.onDestroy?.()
  page = null
  mock.timers.reset()
})

const has = (t) => assert.ok(texts().includes(t), `expected "${t}" in: ${texts().join(' | ')}`)
const alarmTimes = () => [...watch.alarms.values()].map((a) => (a.time * 1000 - START) / 60000)

test('several timers run at once, each with its finish time and alarm', async () => {
  page = await openPage('index')
  tap('10 min')
  tap('5 min')
  tap('1 hr')
  mock.timers.tick(250)
  has('Ends 3:45 PM')
  has('Ends 3:50 PM')
  has('Ends 4:40 PM')
  assert.deepEqual(alarmTimes().sort((a, b) => a - b), [5, 10, 60])
  assert.ok([...watch.alarms.values()].every((a) => a.url === 'page/ring' && a.store))

  mock.timers.tick(60000)
  has('4:00')
  has('9:00')
  has('59:00')
})

test('pausing cancels the alarm, resuming sets a later one', async () => {
  page = await openPage('index')
  tap('5 min')
  mock.timers.tick(60000)
  tap('pause.png')
  mock.timers.tick(250)
  has('Paused')
  assert.equal(watch.alarms.size, 0)

  mock.timers.tick(10 * 60000 - 250)
  has('4:00')
  assert.deepEqual(watch.nav, [])
  tap('play.png')
  mock.timers.tick(250)
  has('Ends 3:55 PM')
  assert.deepEqual(alarmTimes(), [15])
})

test('deleting a timer removes its alarm and only its alarm', async () => {
  page = await openPage('index')
  tap('5 min')
  tap('10 min')
  mock.timers.tick(250)
  tap('delete.png') // the soonest timer is at the top
  mock.timers.tick(250)
  assert.deepEqual(alarmTimes(), [10])
})

// Drags a wheel by whole numbers, holds still, then lets go.
function scroll(i, by) {
  const w = wheel(i)
  const step = by > 0 ? -60 : 60
  w.down(w.middle)
  for (let n = 1; n <= Math.abs(by); n++) {
    mock.timers.tick(20)
    w.move(w.middle + n * step)
  }
  mock.timers.tick(200)
  w.up()
  mock.timers.tick(1000)
}
const durations = () => JSON.parse(watch.storage.timers || '[]').map((t) => t.duration / 1000)

test('scrolling sets the length, with a live finish time, and starts once', async () => {
  page = await openPage('new')
  has('Ends 3:45 PM') // starts at 5 minutes
  scroll(0, 1)
  scroll(1, 7)
  scroll(2, 30)
  mock.timers.setTime(START)
  mock.timers.tick(1000)
  has('Ends 4:52 PM')
  tap('Start')
  tap('Start')
  assert.deepEqual(durations(), [3600 + 12 * 60 + 30])
  assert.equal(watch.alarms.size, 1)
  assert.deepEqual(watch.nav, ['back'])
})

test('wheels go round past zero in both directions', async () => {
  page = await openPage('new')
  scroll(1, -6)
  scroll(2, -1)
  scroll(2, 3)
  tap('Start')
  assert.deepEqual(durations(), [59 * 60 + 2])
})

test('a flick keeps rolling, and lands on a whole number', async () => {
  page = await openPage('new')
  const w = wheel(1)
  w.down(w.middle)
  for (let n = 1; n <= 4; n++) {
    mock.timers.tick(16)
    w.move(w.middle - n * 30)
  }
  w.up()
  mock.timers.tick(3000)
  tap('Start')
  const min = durations()[0] / 60
  assert.ok(Number.isInteger(min) && min > 8, `${min} min`)
  const rows = watch.widgets.filter((x) => /^\d\d$/.test(x.o.text) && x.o.h === 60)
  assert.equal(rows.length, 21)
  assert.ok(rows.every((x) => (x.o.y - 212) % 60 === 0))
})

test('tapping a number beside the middle picks it', async () => {
  page = await openPage('new')
  const w = wheel(1)
  w.down(w.middle + 60)
  w.up()
  mock.timers.tick(1000)
  tap('Start')
  assert.deepEqual(durations(), [360])
})

test('the crown turns the wheel touched last', async () => {
  page = await openPage('new')
  watch.crown(0, -10)
  watch.crown(0, -10) // 20 degrees clockwise: one minute, 5 degrees kept
  scroll(2, 1)
  watch.crown(0, 45)
  tap('Start')
  assert.deepEqual(durations(), [6 * 60 + 58])
  page.onDestroy()
  assert.equal(watch.crown, null)
  page = null
})

test('starting with no time set does nothing', async () => {
  page = await openPage('new')
  scroll(1, -5)
  has('Set a time')
  tap('Start')
  assert.equal(watch.alarms.size, 0)
  assert.deepEqual(watch.nav, [])
  assert.equal(watch.toasts.length, 1)
})

test('adding a quick timer saves it without starting it', async () => {
  page = await openPage('index')
  tap('+ Add')
  assert.deepEqual(watch.nav, ['push page/new'])
  page.onDestroy()

  page = await openPage('new', 'quick')
  has('New quick timer')
  tap('Save') // 5 minutes is there already
  assert.deepEqual(watch.toasts, ['Already a quick timer'])
  scroll(1, 2)
  tap('Save')
  assert.equal(watch.nav.at(-1), 'back')
  assert.deepEqual(durations(), [])
  page.onDestroy()

  page = await openPage('index')
  tap('7 min')
  assert.deepEqual(durations(), [420])
})

test('holding a quick timer removes it, and does not start it', async () => {
  page = await openPage('index')
  hold('5 min')
  mock.timers.tick(250)
  assert.ok(!texts().includes('5 min'))
  assert.deepEqual(durations(), [])
  for (const t of ['1 min', '10 min', '15 min', '30 min', '1 hr']) hold(t)
  page.onDestroy()
  page = await openPage('index') // removing all of them does not bring the defaults back
  assert.ok(!texts().includes('1 min'))
  has('+ Add')
})

test('recent timers show newest first, and holding one makes it quick', async () => {
  const { addTimer } = await import('../timers-app/lib/store.js')
  const recents = () => {
    const t = texts()
    const from = t.indexOf('Recent · hold to save')
    return from < 0 ? [] : t.slice(from + 1, t.indexOf('Quick timers · hold to remove'))
  }
  page = await openPage('index')
  assert.deepEqual(recents(), [])
  for (const min of [2, 3, 90, 5, 4, 2]) addTimer(min * 60000)
  mock.timers.tick(250)
  assert.deepEqual(recents(), ['2 min', '4 min', '1:30:00']) // 5 min has a quick button
  hold('4 min')
  mock.timers.tick(250)
  assert.deepEqual(recents(), ['2 min', '1:30:00', '3 min'])
  has('4 min')
  assert.equal(durations().length, 6)
})

test('quick timers stop at a full grid', async () => {
  const { addQuick, loadQuick } = await import('../timers-app/lib/store.js')
  for (let min = 40; min < 50; min++) addQuick(min * 60000)
  assert.equal(loadQuick().length, 11)
  page = await openPage('index')
  assert.ok(!texts().includes('+ Add'))
})

test('an open list picks up a timer added on another page', async () => {
  const list = await openPage('index')
  const listWidgets = watch.widgets
  page = await openPage('new')
  scroll(1, 2)
  tap('Start')
  page.onDestroy()
  page = list
  watch.widgets = listWidgets
  mock.timers.tick(250)
  has('7:00')
})

test('ring page works from a cold start and stops', async () => {
  page = await openPage('index')
  tap('5 min')
  tap('10 min')
  page.onDestroy()
  mock.timers.tick(5 * 60000)

  page = await openPage('ring') // opened by the alarm
  has("Time's up")
  has('5 min timer')
  has('Finished 3:45 PM')
  assert.equal(watch.buzzes, 1)
  tap('Stop')
  assert.deepEqual(watch.nav, ['replace page/index'])
  assert.equal(JSON.parse(watch.storage.timers).length, 1)
})

test('stopping the last timer returns to the watch face', async () => {
  page = await openPage('index')
  tap('1 min')
  mock.timers.tick(60000)
  assert.deepEqual(watch.nav, ['replace page/ring'])
  page.onDestroy()
  page = await openPage('ring')
  tap('Stop')
  assert.equal(watch.nav.at(-1), 'home')
})

test('repeat starts the same length again', async () => {
  page = await openPage('index')
  tap('1 min')
  page.onDestroy()
  mock.timers.tick(60000)
  page = await openPage('ring')
  tap('Repeat')
  const [t] = JSON.parse(watch.storage.timers)
  assert.equal(t.endAt, START + 2 * 60000)
  assert.ok(watch.alarms.has(t.alarmId))
})

test('a second timer finishing while the first rings is added to the screen', async () => {
  page = await openPage('index')
  tap('1 min')
  mock.timers.tick(10000)
  tap('1 min')
  page.onDestroy()
  mock.timers.tick(50000)
  page = await openPage('ring')
  has("Time's up")
  mock.timers.tick(10000)
  has('2 timers done')
  tap('Stop')
  assert.deepEqual(JSON.parse(watch.storage.timers), [])
})

test('buzzing gives up after a minute', async () => {
  page = await openPage('index')
  tap('1 min')
  page.onDestroy()
  mock.timers.tick(60000)
  page = await openPage('ring')
  mock.timers.tick(60000)
  const buzzes = watch.buzzes
  mock.timers.tick(60000)
  assert.equal(watch.buzzes, buzzes)
  has('Finished 3:41 PM')
})

test('lost alarms are set again, and a refused alarm warns you', async () => {
  page = await openPage('index')
  tap('5 min')
  page.onDestroy()
  watch.alarms.clear()
  page = await openPage('index')
  assert.deepEqual(alarmTimes(), [5])

  watch.alarmsWork = false
  tap('10 min')
  assert.equal(watch.toasts.length, 1)
})

test('there is a limit on how many timers can run', async () => {
  page = await openPage('index')
  for (let i = 0; i < 12; i++) tap('5 min')
  assert.equal(watch.alarms.size, 10)
})

test('watch face: tiles have defaults and can be changed or emptied', async () => {
  const icons = () => watch.widgets.filter((w) => w.o.visible !== false).map((w) => w.o.src || '').filter((p) => /icon\/(?!heart|steps)/.test(p)).map((p) => p.match(/icon\/(\w+)/)[1])
  await openFace()
  assert.deepEqual(icons(), ['bio', 'sleepscore', 'sunset'])
  watch.editSlots = { 213: 'STRESS', 212: 100001 }
  await openFace()
  assert.deepEqual(icons(), ['stress', 'sunset'])
})

test('watch face: sleep score shows, and refreshes', async () => {
  watch.sleepScore = 0
  await openFace()
  const score = watch.widgets.find((w) => w.type === 'TEXT_IMG' && w.o.text)
  assert.equal(score.o.text, '--')
  watch.sleepScore = 91
  watch.widgets.find((w) => w.type === 'WIDGET_DELEGATE').o.resume_call()
  assert.equal(score.o.text, '91u')
  watch.sleepScore = 78
  watch.everyMinute.forEach((fn) => fn())
  assert.equal(score.o.text, '78u')
})

test('watch face: sunrise and sunset swap as each one passes', async () => {
  const shown = () => {
    watch.everyMinute.forEach((fn) => fn())
    const on = watch.widgets.filter((w) => w.o.visible === true)
    assert.equal(on.length, 2) // one icon and one time, never both events
    return on.map((w) => w.o.type || w.o.src.match(/icon\/(\w+)/)[1]).join()
  }
  const at = (h, m) => mock.timers.setTime(new Date(2026, 0, 5, h, m).getTime())
  mock.timers.reset()
  mock.timers.enable({ apis: ['Date'], now: new Date(2026, 0, 5, 0, 5).getTime() })
  await openFace() // sunrise 7:30, sunset 16:30
  assert.equal(shown(), 'sunrise,SUN_RISE')
  at(7, 29)
  assert.equal(shown(), 'sunrise,SUN_RISE')
  at(7, 30)
  assert.equal(shown(), 'sunset,SUN_SET')
  at(16, 29)
  assert.equal(shown(), 'sunset,SUN_SET')
  at(16, 30)
  assert.equal(shown(), 'sunrise,SUN_RISE')
  watch.sun = null // no weather data: still shows exactly one
  at(12, 0)
  assert.equal(shown(), 'sunset,SUN_SET')
})

test('watch face: a failed sleep reading leaves the rest alone', async () => {
  const log = mock.method(console, 'log', () => {})
  watch.sleepScore = undefined
  Object.defineProperty(watch, 'sleepScore', { configurable: true, get() { throw new Error('no permission') } })
  await openFace()
  log.mock.restore()
  Object.defineProperty(watch, 'sleepScore', { configurable: true, writable: true, value: 85 })
  assert.equal(log.mock.callCount(), 1)
  assert.ok(watch.widgets.some((w) => w.o.src === 'images/icon/sunset.png'))
  assert.ok(watch.widgets.some((w) => w.type === 'WATCHFACE_EDIT_MASK'))
})

test('watch face: the Timers button opens the timer app', async () => {
  const { readFileSync } = await import('node:fs')
  const { appId } = JSON.parse(readFileSync(new URL('../timers-app/app.json', import.meta.url))).app
  await openFace()
  watch.widgets.find((w) => w.o.src === 'images/timers.png').on.CLICK_UP()
  assert.deepEqual(watch.nav, [`launch ${appId} page/index`])
})

test('watch face: every part draws without an error', async () => {
  const log = mock.method(console, 'log', () => {})
    await openFace()
  log.mock.restore()
  assert.deepEqual(log.mock.calls.map((c) => c.arguments[0]), [])
  const types = new Set(watch.widgets.map((w) => w.type))
  for (const t of ['IMG_TIME', 'IMG_DATE', 'IMG_WEEK', 'IMG_LEVEL', 'TEXT_IMG']) assert.ok(types.has(t), t)
})

test('watch face: every image it uses exists', async () => {
  const { existsSync } = await import('node:fs')
  watch.editSlots = { 213: 100004, 214: 'SPO2' }
  await openFace()
  const paths = new Set(JSON.stringify(watch.widgets.map((w) => w.o)).match(/images\/[\w/]+\.png/g))
  assert.ok(paths.size > 100)
  for (const p of paths) {
    assert.ok(existsSync(new URL('../watchface/assets/bipmax.w432-s/' + p, import.meta.url)), p)
  }
})
