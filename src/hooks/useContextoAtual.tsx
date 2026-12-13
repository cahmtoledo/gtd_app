import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { useDados } from './useDados'
import { useAgendaPropria, useAgora } from './useAgenda'
import { contextoNoInstante, mesclarAdjacentes, proximoSegmento, segmentosDoDia, type Segmento } from '../lib/agenda'
import { dataISO } from '../lib/datas'
import type { Contexto } from '../types'

interface Valor {
  agora: number
  atual: { segmento: Segmento; contexto: Contexto | undefined } | null
  proximo: { segmento: Segmento; contexto: Contexto | undefined } | null
}

const Ctx = createContext<Valor>({ agora: Date.now(), atual: null, proximo: null })

export function ContextoAtualProvider({ children }: { children: ReactNode }) {
  const { contextos } = useDados()
  const agora = useAgora()
  const hoje = dataISO(agora)
  const { dados } = useAgendaPropria(hoje, hoje)

  const valor = useMemo<Valor>(() => {
    const segs = mesclarAdjacentes(segmentosDoDia(hoje, dados))
    const achar = (s: Segmento | undefined) => (s ? { segmento: s, contexto: contextos.find((c) => c.id === s.contextoId) } : null)
    return { agora, atual: achar(contextoNoInstante(segs, agora)), proximo: achar(proximoSegmento(segs, agora)) }
  }, [agora, hoje, dados, contextos])

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export const useContextoAtual = () => useContext(Ctx)
