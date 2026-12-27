// Each part of the face lives in its own file under parts/.
// To add something permanent: write a new part and call it here.
// To add a choice to the bottom slots: add a line to parts/slots.js.
import { drawBattery } from './parts/battery'
import { drawDate } from './parts/date'
import { drawSlots } from './parts/slots'
import { drawTime } from './parts/time'
import { drawWeather } from './parts/weather'

// With no slots in use, everything moves down so the face stays centred.
const SHIFT_WHEN_EMPTY = 56

// If one part fails, log it and carry on, so the rest of the face still shows.
function draw(name, part, dy) {
  try {
    return part(dy)
  } catch (e) {
    console.log(`could not draw ${name}: ${e}`)
  }
}

WatchFace({
  onInit() {},

  build() {
    const slotsInUse = draw('slots', drawSlots)
    const dy = slotsInUse ? 0 : SHIFT_WHEN_EMPTY
    draw('battery', drawBattery, dy)
    draw('date', drawDate, dy)
    draw('time', drawTime, dy)
    draw('weather', drawWeather, dy)
  },

  onDestroy() {},
})
