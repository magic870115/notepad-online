"use client"

import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react'
import { listCategories, type CategoryDTO } from './api'

interface ScheduleContextValue {
  categories: CategoryDTO[]
  categoryMap: Record<string, CategoryDTO>
  reloadCategories: () => Promise<void>
}

const Ctx = createContext<ScheduleContextValue | null>(null)

export function ScheduleProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<CategoryDTO[]>([])

  const reloadCategories = useCallback(async () => {
    try {
      setCategories(await listCategories())
    } catch {
      /* 忽略,视图各自处理错误 */
    }
  }, [])

  useEffect(() => {
    listCategories().then(setCategories).catch(() => {})
  }, [])

  const categoryMap = categories.reduce<Record<string, CategoryDTO>>((acc, c) => {
    acc[c.id] = c
    return acc
  }, {})

  return <Ctx.Provider value={{ categories, categoryMap, reloadCategories }}>{children}</Ctx.Provider>
}

export function useSchedule() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useSchedule must be used within ScheduleProvider')
  return v
}
