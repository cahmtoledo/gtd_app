import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fimDoDia, inicioDoDia, somarDias, HORA } from '../lib/datas'
import type { DadosAgenda, Ocupacao } from '../lib/agenda'
import { useDados } from './useDados'
import type { AgendaOutraResposta, BlocoDia, Compromisso, Contexto } from '../types'

export interface AgendaCarregada {
  dados: DadosAgenda
  contextos: Contexto[]
  compromissos: Compromisso[]
  carregando: boolean
  erro: string | null
  somenteLeitura: boolean
  nomeDona?: string
  semConta?: boolean
}

const VAZIO: DadosAgenda = { template: [], diasPersonalizados: [], blocosDia: [], ocupacoes: [], diaTodo: [] }

/** Agenda da própria usuária entre as datas (inclusive). */
export function useAgendaPropria(de: string, ate: string): AgendaCarregada & { recarregar: () => void } {
  const { template, acoes, contextos, versaoAgenda } = useDados()
  const [dias, setDias] = useState<string[]>([])
  const [blocos, setBlocos] = useState<BlocoDia[]>([])
  const [compromissos, setCompromissos] = useState<Compromisso[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    let cancelado = false
    const ini = new Date(inicioDoDia(somarDias(de, -1))).toISOString()
    const fim = new Date(fimDoDia(somarDias(ate, 1))).toISOString()
    ;(async () => {
      const [d, b, c] = await Promise.all([
        supabase.from('dias_personalizados').select('data').gte('data', de).lte('data', ate),
        supabase.from('blocos_dia').select('id,data,hora_inicio,hora_fim,contexto_id').gte('data', de).lte('data', ate),
        supabase.from('compromissos').select('id,titulo,inicio,fim,notas').lt('inicio', fim).gt('fim', ini).order('inicio'),
      ])
      if (cancelado) return
      const falha = d.error ?? b.error ?? c.error
      if (falha) setErro(falha.message)
      else {
        setErro(null)
        setDias((d.data ?? []).map((x) => x.data as string))
        setBlocos((b.data ?? []) as BlocoDia[])
        setCompromissos((c.data ?? []) as Compromisso[])
      }
      setCarregando(false)
    })()
    return () => { cancelado = true }
  }, [de, ate, versaoAgenda, tick])

  const dados = useMemo<DadosAgenda>(() => {
    const ocupacoes: Ocupacao[] = compromissos.map((c) => ({
      id: c.id, titulo: c.titulo, tipo: 'compromisso', inicio: Date.parse(c.inicio), fim: Date.parse(c.fim),
    }))
    for (const a of acoes) {
      if (a.status === 'agendada' && !a.concluida_em && a.inicio) {
        const inicio = Date.parse(a.inicio)
        ocupacoes.push({ id: a.id, titulo: a.titulo, tipo: 'acao', inicio, fim: a.fim ? Date.parse(a.fim) : inicio + HORA })
      }
    }
    const diaTodo = acoes
      .filter((a) => a.status === 'agendada' && !a.concluida_em && a.dia_agendado)
      .map((a) => ({ id: a.id, titulo: a.titulo, dia: a.dia_agendado as string }))
    return { template, diasPersonalizados: dias, blocosDia: blocos, ocupacoes, diaTodo }
  }, [template, dias, blocos, compromissos, acoes])

  const recarregar = useCallback(() => setTick((t) => t + 1), [])
  return { dados, contextos, compromissos, carregando, erro, somenteLeitura: false, recarregar }
}

/** Agenda da outra usuária (somente leitura, via função segura do banco). */
export function useAgendaOutra(de: string, ate: string, ativo: boolean): AgendaCarregada {
  const [estado, setEstado] = useState<AgendaCarregada>({
    dados: VAZIO, contextos: [], compromissos: [], carregando: true, erro: null, somenteLeitura: true,
  })

  useEffect(() => {
    if (!ativo) return
    let cancelado = false
    ;(async () => {
      const { data, error } = await supabase.rpc('agenda_outra', { p_de: de, p_ate: ate })
      if (cancelado) return
      if (error) {
        setEstado((e) => ({ ...e, carregando: false, erro: error.message }))
        return
      }
      if (!data) {
        setEstado({ dados: VAZIO, contextos: [], compromissos: [], carregando: false, erro: null, somenteLeitura: true, semConta: true })
        return
      }
      const r = data as AgendaOutraResposta
      const ocupacoes: Ocupacao[] = [
        ...r.compromissos.map((c) => ({ id: c.id, titulo: c.titulo, tipo: 'compromisso' as const, inicio: Date.parse(c.inicio), fim: Date.parse(c.fim) })),
        ...r.agendadas.map((a) => {
          const inicio = Date.parse(a.inicio)
          return { id: a.id, titulo: a.titulo, tipo: 'acao' as const, inicio, fim: a.fim ? Date.parse(a.fim) : inicio + HORA }
        }),
      ]
      setEstado({
        dados: {
          template: r.template, diasPersonalizados: r.dias_personalizados, blocosDia: r.blocos_dia, ocupacoes,
          diaTodo: (r.agendadas_dia ?? []).map((a) => ({ id: a.id, titulo: a.titulo, dia: a.dia })),
        },
        contextos: r.contextos, compromissos: [], carregando: false, erro: null, somenteLeitura: true, nomeDona: r.nome,
      })
    })()
    return () => { cancelado = true }
  }, [de, ate, ativo])

  return estado
}

/** Relógio que atualiza a cada 30 s. */
export function useAgora(): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  return agora
}
