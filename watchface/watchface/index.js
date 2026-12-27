// Each part of the face lives in its own file under parts/, top to bottom.
// To add something permanent: write a new part and add it to PARTS.
// To add a choice to the three tiles: add a line to parts/slots.js.
import { drawDate } from './parts/date'
import { drawGoals } from './parts/goals'
import { drawSlots } from './parts/slots'
import { drawStatus } from './parts/status'
import { drawTime } from './parts/time'
import { drawTimersButton } from './parts/timers'
import { drawWeather } from './parts/weather'

const PARTS = [drawStatus, drawDate, drawTime, drawWeather, drawGoals, drawSlots, drawTimersButton]

WatchFace({
  onInit() {},

  build() {
    PARTS.forEach((draw, i) => {
      // If one part fails, log it and carry on, so the rest still shows.
      try {
        draw()
      } catch (e) {
        console.log(`could not draw part ${i}: ${e}`)
      }
    })
  },

  onDestroy() {},
})
