/** Ablation experiment: React without memoization. Takes the place of `react` in the app code. */
export { Component, Suspense, lazy, useEffect, useState } from 'react'

export const memo = <T>(component: T): T => component
export const useMemo = <T>(compute: () => T): T => compute()
export const useCallback = <T>(callback: T): T => callback
