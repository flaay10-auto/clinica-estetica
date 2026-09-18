import { useMemo, useState } from 'react'
import { type QuickFilterKey, type DateRange, resolveQuickFilter, customRange, todaySP } from './dateRange'

export function useDateFilter(defaultKey: QuickFilterKey = 'hoje') {
  const [key, setKey] = useState<QuickFilterKey>(defaultKey)
  const [customStart, setCustomStart] = useState<string>(todaySP())
  const [customEnd, setCustomEnd] = useState<string>(todaySP())

  const range: DateRange = useMemo(() => {
    if (key === 'custom') return customRange(customStart, customEnd)
    return resolveQuickFilter(key)
  }, [key, customStart, customEnd])

  function selectQuick(k: QuickFilterKey) {
    setKey(k)
  }

  function selectCustom(start: string, end: string) {
    setCustomStart(start)
    setCustomEnd(end)
    setKey('custom')
  }

  return { key, range, customStart, customEnd, selectQuick, selectCustom }
}

export type UseDateFilterReturn = ReturnType<typeof useDateFilter>
