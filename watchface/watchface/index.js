// Each part of the face lives in its own file under parts/, top to bottom.
// To add something permanent: write a new part and add it to PARTS.
// To add a choice to the three tiles: add a line to parts/slots.js.
import { drawAir } from './parts/air'
import { drawDate } from './parts/date'
import { drawSlots } from './parts/slots'
import { drawStatus } from './parts/status'
import { drawSteps } from './parts/steps'
import { drawTime } from './parts/time'
import { drawTimersButton } from './parts/timers'
import { drawWeather } from './parts/weather'

const PARTS = [drawStatus, drawDate, drawTime, drawWeather, drawSteps, drawAir, drawSlots, drawTimersButton]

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
