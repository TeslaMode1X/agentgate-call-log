/**
 * The app in a frame with the real React DevTools Profiler below it (react-devtools-inline).
 * scripts/profile-react.mjs opens this page, records interactions and reads `window.devtoolsStore`.
 */
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { createBridge, createStore, initialize } from 'react-devtools-inline/frontend'

const frame = document.querySelector<HTMLIFrameElement>('#app')!
const target = frame.contentWindow!

const bridge = createBridge(target)
const store = createStore(bridge)
const DevTools = initialize(target, { bridge, store })
Object.assign(window, { devtoolsStore: store })

createRoot(document.querySelector('#devtools')!).render(
  createElement(DevTools, { browserTheme: 'light', defaultTab: 'profiler', showTabBar: true }),
)

// The backend inside the frame may start only when the panel is listening.
frame.onload = () => target.postMessage({ type: 'activate-devtools' }, '*')
frame.src = `/${window.location.search}`
