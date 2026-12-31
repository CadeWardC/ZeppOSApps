// Saved timers, plus the system alarm behind each running one.
// The alarm is what wakes the watch when the app is closed.
import { LocalStorage } from '@zos/storage'
import * as alarm from '@zos/alarm'
import {
  DEFAULT_QUICK,
  MAX_QUICK,
  createTimer,
  isFinished,
  isRunning,
  pause,
  restart,
  resume,
  withQuick,
  withRecent,
} from './timers'

const KEY = 'timers'
const QUICK = 'quick'
const RECENT = 'recent'
const RING_PAGE = 'page/ring'

function read(key, fallback) {
  // LocalStorage caches what it reads, and every page has its own copy of this
  // module, so open it fresh each time or pages would see each other's old data.
  try {
    return JSON.parse(new LocalStorage().getItem(key, 'null')) || fallback
  } catch (e) {
    console.log('could not read ' + key + ': ' + e)
    return fallback
  }
}

function write(key, list) {
  new LocalStorage().setItem(key, JSON.stringify(list))
  getApp()._options.globalData.rev += 1
}

export function load() {
  return read(KEY, [])
}

function save(list) {
  write(KEY, list)
}

export function loadQuick() {
  return read(QUICK, DEFAULT_QUICK)
}

export function loadRecent() {
  return read(RECENT, [])
}

// Returns false if it is already there or the list is full.
export function addQuick(ms) {
  const quick = loadQuick()
  if (quick.includes(ms) || quick.length >= MAX_QUICK) return false
  write(QUICK, withQuick(quick, ms))
  return true
}

export function removeQuick(ms) {
  write(QUICK, loadQuick().filter((x) => x !== ms))
}

export function revision() {
  return getApp()._options.globalData.rev
}

function clearAlarm(t) {
  if (t.alarmId) alarm.cancel(t.alarmId)
  t.alarmId = 0
}

// Returns false if the watch refused the alarm.
function setAlarm(t) {
  clearAlarm(t)
  t.alarmId =
    alarm.set({
      url: RING_PAGE,
      time: Math.round(t.endAt / 1000),
      store: true, // survives a restart of the watch
      repeat_type: alarm.REPEAT_ONCE,
    }) || 0
  return t.alarmId !== 0
}

// Applies `change` to one timer and saves. Returns false if its alarm failed.
function update(id, change) {
  const list = load()
  const t = list.find((x) => x.id === id)
  if (!t) return true
  change(t)
  let ok = true
  if (isRunning(t)) ok = setAlarm(t)
  else clearAlarm(t)
  save(list)
  return ok
}

export function addTimer(duration) {
  const list = load()
  const t = createTimer(list, duration, Date.now())
  const ok = setAlarm(t)
  list.push(t)
  save(list)
  write(RECENT, withRecent(loadRecent(), duration))
  return ok
}

export function pauseTimer(id) {
  return update(id, (t) => pause(t, Date.now()))
}

export function resumeTimer(id) {
  return update(id, (t) => resume(t, Date.now()))
}

export function restartTimer(id) {
  return update(id, (t) => restart(t, Date.now()))
}

export function removeTimers(ids) {
  const list = load()
  list.filter((t) => ids.includes(t.id)).forEach(clearAlarm)
  save(list.filter((t) => !ids.includes(t.id)))
}

export function finishedTimers() {
  const now = Date.now()
  return load().filter((t) => isFinished(t, now))
}

// Run when the app opens: replaces any alarm the watch has lost.
export function repairAlarms() {
  const known = alarm.getAllAlarms() || []
  const now = Date.now()
  const list = load()
  const lost = list.filter((t) => isRunning(t) && !isFinished(t, now) && !known.includes(t.alarmId))
  if (!lost.length) return
  lost.forEach(setAlarm)
  save(list)
}
