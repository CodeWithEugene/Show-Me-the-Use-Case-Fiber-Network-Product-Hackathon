'use client'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from './api'
import { formatMoney, type Rates, type DisplayCurrency } from './money'

export interface Me {
  id: string; email: string; role: 'tutor' | 'student' | 'operator'; status: string; display_name: string
  display_currency: 'USD' | 'KES'; time_zone: string; is_demo: boolean
}
interface AppState { me: Me | null | undefined; rates: Rates | null; reloadMe: () => Promise<void> }

const Ctx = createContext<AppState>({ me: undefined, rates: null, reloadMe: async () => {} })

export function AppProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null | undefined>(undefined)
  const [rates, setRates] = useState<Rates | null>(null)
  const reloadMe = useCallback(async () => {
    try { setMe(await api<Me>("/app/me")) } catch { setMe(null) }
  }, [])
  useEffect(() => {
    void reloadMe()
    api<Rates>('/app/money/rates').then(setRates, () => setRates(null))
  }, [reloadMe])
  return <Ctx value={{ me, rates, reloadMe }}>{children}</Ctx>
}

export const useApp = () => useContext(Ctx)

/** Formats shannons in the viewer's display currency. CKB goes in the tooltip. */
export function useMoney() {
  const { me, rates } = useApp()
  const currency: DisplayCurrency = me?.display_currency ?? 'USD'
  return {
    fmt: (amount: string | bigint | null | undefined) => (amount == null || !rates ? '…' : formatMoney(amount, currency, rates)),
    ckb: (amount: string | bigint | null | undefined) => (amount == null || !rates ? '' : formatMoney(amount, 'CKB', rates)),
    currency, rates,
  }
}
