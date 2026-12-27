// Button that opens the Timers app from this same project.
import * as hmUI from '@zos/ui'
import { launchApp } from '@zos/router'
import { picture } from './common'

const TIMERS_APP_ID = 1096201 // must match timers-app/app.json

export function drawTimersButton() {
  const button = picture('images/timers.png', 116, 446)
  button.addEventListener(hmUI.event.CLICK_UP, () => {
    launchApp({ appId: TIMERS_APP_ID, url: 'page/index' })
  })
}
