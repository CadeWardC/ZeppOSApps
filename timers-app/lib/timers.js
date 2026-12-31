// Pure timer logic: no watch APIs in here, so test/ can run it in Node.
//
// A timer is { id, duration, endAt, left, alarmId }
//   running: endAt is a UTC timestamp in ms, left is null
//   paused:  endAt is null, left is the ms still to go

export const MAX_TIMERS = 10
export const MAX_QUICK = 11 // with the Add button, four full rows
const MAX_RECENT = 20 // more than MAX_QUICK, so hiding quick ones still leaves some

const SECOND = 1000
const MINUTE = 60 * SECOND
const HOUR = 60 * MINUTE

// The watch's alarms only have one-second precision, so every end time is
// rounded up to a whole second. The alarm and the countdown then agree.
function endAfter(now, ms) {
  return Math.ceil((now + ms) / SECOND) * SECOND
}

export function createTimer(list, duration, now) {
  const id = list.reduce((max, t) => Math.max(max, t.id), 0) + 1
  return { id, duration, endAt: endAfter(now, duration), left: null, alarmId: 0 }
}

export function isRunning(t) {
  return t.endAt !== null
}

// Capped at the full length, so rounding never shows "5:01" on a 5 min timer.
export function remaining(t, now) {
  const left = isRunning(t) ? t.endAt - now : t.left
  return Math.max(0, Math.min(t.duration, left))
}

export function isFinished(t, now) {
  return isRunning(t) && t.endAt <= now
}

export function pause(t, now) {
  if (!isRunning(t)) return
  t.left = remaining(t, now)
  t.endAt = null
}

export function resume(t, now) {
  if (isRunning(t)) return
  t.endAt = endAfter(now, t.left)
  t.left = null
}

export function restart(t, now) {
  t.endAt = endAfter(now, t.duration)
  t.left = null
}

// Running timers first, soonest at the top, then paused ones.
export function sortTimers(list) {
  return list.slice().sort((a, b) => {
    if (isRunning(a) !== isRunning(b)) return isRunning(a) ? -1 : 1
    return isRunning(a) ? a.endAt - b.endAt || a.id - b.id : a.left - b.left || a.id - b.id
  })
}

function pad(n) {
  return n < 10 ? '0' + n : '' + n
}

export function formatRemaining(ms) {
  const total = Math.ceil(ms / SECOND)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

export function formatClock(at, is24) {
  const d = new Date(at)
  const h = d.getHours()
  const m = pad(d.getMinutes())
  if (is24) return `${pad(h)}:${m}`
  return `${h % 12 || 12}:${m} ${h < 12 ? 'AM' : 'PM'}`
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function sameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()
}

// "3:45 PM", with the day in front when it isn't today: "Tue 3:45 PM".
export function formatEnd(at, now, is24) {
  const end = new Date(at)
  const clock = formatClock(at, is24)
  return sameDay(end, new Date(now)) ? clock : `${DAYS[end.getDay()]} ${clock}`
}

export function formatDuration(ms) {
  const total = Math.round(ms / SECOND)
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const parts = []
  if (h) parts.push(`${h} hr`)
  if (m) parts.push(`${m} min`)
  if (s) parts.push(`${s} sec`)
  return parts.join(' ')
}

// Short enough for a small button: "5 min", "1 hr", "45 sec", or "1:30:00".
export function formatShort(ms) {
  const text = formatDuration(ms)
  return text.split(' ').length > 2 ? formatRemaining(ms) : text
}

export function partsToMs(h, m, s) {
  return h * HOUR + m * MINUTE + s * SECOND
}

// Quick and recent timers are plain lists of lengths in ms.
export const DEFAULT_QUICK = [1, 5, 10, 15, 30, 60].map((min) => min * MINUTE)

export function withQuick(quick, ms) {
  return quick.concat(ms).sort((a, b) => a - b)
}

export function withRecent(recent, ms) {
  return [ms].concat(recent.filter((x) => x !== ms)).slice(0, MAX_RECENT)
}

// Newest first, leaving out any that already have a quick button.
export function recentToShow(recent, quick, count) {
  return recent.filter((ms) => !quick.includes(ms)).slice(0, count)
}
