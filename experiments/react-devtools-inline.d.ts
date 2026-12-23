declare module 'react-devtools-inline/backend' {
  export function initialize(target: Window): void
  export function activate(target: Window): void
}

declare module 'react-devtools-inline/frontend' {
  import type { ComponentType } from 'react'

  export function createBridge(target: Window): object
  export function createStore(bridge: object): object
  export function initialize(
    target: Window,
    options: { bridge: object; store: object },
  ): ComponentType<{ browserTheme?: string; defaultTab?: string; showTabBar?: boolean }>
}
