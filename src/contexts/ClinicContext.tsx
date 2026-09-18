import React, { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { ClinicConfig, ClinicHours } from '../types'

interface ClinicContextValue {
  clinic: ClinicConfig | null
  hours: ClinicHours[]
  loading: boolean
  refresh: () => Promise<void>
}

const ClinicContext = createContext<ClinicContextValue | undefined>(undefined)

export function ClinicProvider({ children }: { children: React.ReactNode }) {
  const [clinic, setClinic] = useState<ClinicConfig | null>(null)
  const [hours, setHours] = useState<ClinicHours[]>([])
  const [loading, setLoading] = useState(true)

  async function load() {
    setLoading(true)
    const [{ data: clinicData }, { data: hoursData }] = await Promise.all([
      supabase.from('clinic_config').select('*').eq('id', 1).single(),
      supabase.from('clinic_hours').select('*'),
    ])
    setClinic(clinicData ?? null)
    setHours(hoursData ?? [])
    setLoading(false)
  }

  useEffect(() => {
    load()

    const channel = supabase
      .channel('clinic_config_changes')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'clinic_config', filter: 'id=eq.1' },
        payload => {
          setClinic(payload.new as ClinicConfig)
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'clinic_hours' },
        () => {
          supabase
            .from('clinic_hours')
            .select('*')
            .then(({ data }) => setHours(data ?? []))
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  return (
    <ClinicContext.Provider value={{ clinic, hours, loading, refresh: load }}>
      {children}
    </ClinicContext.Provider>
  )
}

export function useClinic(): ClinicContextValue {
  const ctx = useContext(ClinicContext)
  if (!ctx) throw new Error('useClinic must be used inside ClinicProvider')
  return ctx
}
