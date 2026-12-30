import { afterEach, beforeEach, mock, test } from 'node:test'
import assert from 'node:assert/strict'

process.env.TZ = 'America/New_York'
const { watch, reset, openPage, openFace, texts, tap } = await import('./watch.js')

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

test('keypad shows the finish time and starts the timer once', async () => {
  page = await openPage('new')
  has('Enter a time')
  tap('0')
  for (const d of '1230') tap(d)
  has('00h 12m 30s')
  has('Ends 3:52 PM')
  mock.timers.tick(30000)
  has('Ends 3:53 PM')
  tap('start.png')
  tap('start.png')
  assert.equal(watch.alarms.size, 1)
  assert.deepEqual(watch.nav, ['back'])
})

test('starting with no time entered does nothing', async () => {
  page = await openPage('new')
  tap('start.png')
  assert.equal(watch.alarms.size, 0)
  assert.equal(watch.toasts.length, 1)
})

test('an open list picks up a timer added on another page', async () => {
  const list = await openPage('index')
  const listWidgets = watch.widgets
  page = await openPage('new')
  tap('5')
  tap('start.png')
  page.onDestroy()
  page = list
  watch.widgets = listWidgets
  mock.timers.tick(250)
  has('0:05')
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
