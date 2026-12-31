// A stand-in for the watch, so the real pages can run in Node.
// It records what the code asks for: widgets, alarms, page changes, buzzes.
// There is deliberately no global hmUI: from API 2.0 the watch only offers it as
// an import from '@zos/ui', and using the global leaves the screen black.
import { registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import path from 'node:path'

const ROOT = path.join(import.meta.dirname, '..')
const names = (list) => Object.fromEntries(list.map((n) => [n, n]))

export const watch = (globalThis.__watch = {
  widgets: [],
  alarms: new Map(),
  storage: {},
  nav: [],
  toasts: [],
  buzzes: 0,
  is24: false,
  alarmsWork: true,
  nextAlarm: 1,
  editSlots: {},
  sleepScore: 85,
  everyMinute: [],
  sun: [7, 16],
  crown: null,
})

class Widget {
  constructor(type, options) {
    this.type = type
    this.o = { ...options }
    if (type === 'WATCHFACE_EDIT_GROUP') this.current = watch.editSlots[options.edit_id] ?? options.default_type
    watch.widgets.push(this)
  }
  setProperty(prop, value) {
    if (!watch.widgets.includes(this)) throw new Error('used a deleted widget')
    if (prop === 'MORE') Object.assign(this.o, value)
    else this.o[prop.toLowerCase()] = value
  }
  addEventListener(event, fn) {
    this.on = { ...this.on, [event]: fn }
  }
  getProperty() {
    return this.current
  }
}

const any = new Proxy({}, { get: (_, key) => (typeof key === 'string' ? key : undefined) })
const createWidget = (type, options) => new Widget(type, options)

const modules = {
  '@zos/ui': {
    createWidget,
    deleteWidget: (w) => watch.widgets.splice(watch.widgets.indexOf(w), 1),
    widget: any, align: any, text_style: any, prop: any,
    data_type: any, edit_type: any, event: any,
    show_level: { ONLY_NORMAL: 1, ONLY_AOD: 2, ONLY_EDIT: 4 },
    setStatusBarVisible() {},
  },
  '@zos/router': {
    push: (o) => watch.nav.push('push ' + o.url),
    replace: (o) => watch.nav.push('replace ' + o.url),
    back: () => watch.nav.push('back'),
    home: () => watch.nav.push('home'),
    launchApp: (o) => watch.nav.push(`launch ${o.appId} ${o.url}`),
  },
  '@zos/interaction': {
    showToast: (o) => watch.toasts.push(o.content),
    onDigitalCrown: (o) => (watch.crown = o.callback),
    offDigitalCrown: () => (watch.crown = null),
  },
  '@zos/settings': { getTimeFormat: () => (watch.is24 ? 24 : 12), TIME_FORMAT_24: 24 },
  '@zos/storage': {
    // Like the real one, each instance keeps the copy it first read.
    LocalStorage: class {
      constructor() { this.data = { ...watch.storage } }
      getItem(k, d) { return k in this.data ? this.data[k] : d }
      setItem(k, v) { this.data[k] = v; watch.storage = { ...this.data } }
    },
  },
  '@zos/alarm': {
    REPEAT_ONCE: 0,
    set(o) {
      if (!watch.alarmsWork) return 0
      watch.alarms.set(watch.nextAlarm, o)
      return watch.nextAlarm++
    },
    cancel: (id) => watch.alarms.delete(id),
    getAllAlarms: () => [...watch.alarms.keys()],
  },
  '@zos/sensor': {
    ...names(['VIBRATOR_SCENE_STRONG_REMINDER']),
    Time: class {
      onPerMinute(fn) { watch.everyMinute.push(fn) }
      getHours() { return new Date().getHours() }
      getMinutes() { return new Date().getMinutes() }
    },
    Weather: class {
      getForecast() {
        const [rise, set] = watch.sun
        return { tideData: { data: [{ sunrise: { hour: rise, minute: 30 }, sunset: { hour: set, minute: 30 } }] } }
      }
    },
    Sleep: class { updateInfo() {} getInfo() { return { score: watch.sleepScore } } },
    Vibrator: class { start() { watch.buzzes++ } stop() {} },
    SystemSounds: class { getEnabled() { return false } stop() {} },
  },
  '@zos/display': Object.fromEntries(
    ['pauseDropWristScreenOff', 'pausePalmScreenOff', 'resetDropWristScreenOff', 'resetPalmScreenOff', 'setPageBrightTime'].map((n) => [n, () => 0]),
  ),
}
watch.modules = modules

registerHooks({
  resolve(spec, context, next) {
    if (modules[spec]) return { url: 'zos:' + spec, shortCircuit: true }
    if (spec.startsWith('.') && !path.extname(spec)) return next(spec + '.js', context)
    return next(spec, context)
  },
  load(url, context, next) {
    if (!url.startsWith('zos:')) return next(url, context)
    const name = url.slice(4)
    const source = Object.keys(modules[name]).map((k) => `export const ${k} = globalThis.__watch.modules['${name}'].${k}`).join('\n')
    return { format: 'module', source, shortCircuit: true }
  },
})

const app = { _options: { globalData: { rev: 0 } } }
globalThis.getApp = () => app
export function reset() {
  Object.assign(watch, {
    widgets: [], alarms: new Map(), storage: {}, nav: [], toasts: [], buzzes: 0,
    is24: false, alarmsWork: true, nextAlarm: 1, editSlots: {}, sleepScore: 85, everyMinute: [], sun: [7, 16], crown: null,
  })
}

let loads = 0
async function open(file, register, params) {
  let page
  globalThis[register] = (options) => (page = options)
  await import(pathToFileURL(path.join(ROOT, file)).href + '?' + loads++)
  watch.widgets = []
  page.onInit(params)
  page.build()
  return page
}

export const openPage = (name, params) => open(`timers-app/page/${name}.js`, 'Page', params)
export const openFace = () => open('watchface/watchface/index.js', 'WatchFace')

export const texts = () => watch.widgets.map((w) => w.o.text).filter(Boolean)

function button(match) {
  const w = watch.widgets.find((x) => x.type === 'BUTTON' && (x.o.text === match || x.o.normal_src === match))
  if (!w) throw new Error(`no button "${match}" in: ${texts().join(' | ')}`)
  return w
}

export const tap = (match) => button(match).o.click_func()

// Holds a button, then lets go, which may count as a tap too.
export function hold(match) {
  const { longpress_func, click_func } = button(match).o
  longpress_func()
  click_func()
}

// A scroll wheel on the new timer page: 0 is hours, 1 minutes, 2 seconds.
export function wheel(i) {
  const { on, o } = watch.widgets.filter((w) => w.on?.MOVE)[i]
  const x = o.x + o.w / 2
  return {
    down: (y) => on.CLICK_DOWN({ x, y }),
    move: (y) => on.MOVE({ x, y }),
    up: (y) => on.CLICK_UP({ x, y }),
    middle: o.y + o.h / 2,
  }
}
