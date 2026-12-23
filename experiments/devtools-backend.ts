/** Profiling build only: installs the React DevTools hook before React loads. */
import { activate, initialize } from 'react-devtools-inline/backend'

initialize(window)

// The page that embeds the DevTools panel (devtools.html) sends this when the panel is ready.
window.addEventListener('message', ({ data }) => {
  if (data?.type === 'activate-devtools') activate(window)
})
