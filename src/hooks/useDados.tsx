import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase, mensagemErro } from '../lib/supabase'
import { deInputLocal, HORA } from '../lib/datas'
import type {
  Acao, AcaoContexto, Area, BlocoTemplate, Captura, Contexto, Estagio, Fase, Perfil, Projeto, StatusAcao,
} from '../types'

export interface AcaoForm {
  titulo: string
  projeto_id: string | null
  area_id: string | null
  status: StatusAcao
  delegada_para: string
  inicio: string // valor de datetime-local ("" quando não agendada por horário)
  fim: string
  tipo_agenda: 'horario' | 'dia'
  dia: string // YYYY-MM-DD quando agendada para o dia, sem horário
  prazo: string // data limite (diferente de agendamento)
  cobrar_em: string // quando delegada: data para cobrar
  notas: string
  contextos: string[]
}

export interface ProjetoForm {
  titulo: string
  area_id: string | null
  prazo: string
  situacao: 'ativo' | 'futuro'
  fase: Fase | ''
  estagio: Estagio | ''
  lembrete_em: string
  notas: string
}

export interface Fluxo { tipo: 'conclusao' | 'ativacao'; projetoId: string }

interface Dados {
  carregando: boolean
  erro: string | null
  perfil: Perfil | null
  areas: Area[]
  contextos: Contexto[]
  projetos: Projeto[]
  acoes: Acao[]
  acaoContextos: AcaoContexto[]
  capturas: Captura[]
  template: BlocoTemplate[]
  versaoAgenda: number
  fluxo: Fluxo | null
  setFluxo: (f: Fluxo | null) => void
  recarregar: () => Promise<void>
  invalidarAgenda: () => void
  contextosDaAcao: (acaoId: string) => string[]
  api: Api
}

interface Api {
  adicionarCaptura: (texto: string) => Promise<void>
  removerCaptura: (id: string) => Promise<void>
  atualizarCaptura: (id: string, texto: string) => Promise<void>
  ajustarCobranca: (id: string, data: string | null) => Promise<void>
  salvarAcao: (form: AcaoForm, id?: string) => Promise<string>
  concluirAcao: (acao: Acao) => Promise<void>
  reabrirAcao: (id: string) => Promise<void>
  excluirAcao: (id: string) => Promise<void>
  salvarProjeto: (form: ProjetoForm, id?: string) => Promise<string>
  finalizarProjeto: (id: string) => Promise<void>
  pausarProjeto: (id: string) => Promise<void>
  ativarProjeto: (id: string) => Promise<void>
  reabrirProjeto: (id: string) => Promise<void>
  excluirProjeto: (id: string) => Promise<void>
  adiarLembrete: (id: string, novaData: string) => Promise<void>
  salvarArea: (nome: string, id?: string) => Promise<void>
  excluirArea: (id: string) => Promise<void>
  salvarContexto: (nome: string, cor: string, id?: string) => Promise<void>
  excluirContexto: (id: string) => Promise<void>
  salvarNome: (nome: string) => Promise<void>
}

const Ctx = createContext<Dados | null>(null)
const nuloSeVazio = (v: string) => (v.trim() === '' ? null : v)

async function ok<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  const { data, error } = await p
  if (error) throw new Error(mensagemErro(error))
  return data
}

export function DadosProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)
  const [areas, setAreas] = useState<Area[]>([])
  const [contextos, setContextos] = useState<Contexto[]>([])
  const [projetos, setProjetos] = useState<Projeto[]>([])
  const [acoes, setAcoes] = useState<Acao[]>([])
  const [acaoContextos, setAcaoContextos] = useState<AcaoContexto[]>([])
  const [capturas, setCapturas] = useState<Captura[]>([])
  const [template, setTemplate] = useState<BlocoTemplate[]>([])
  const [versaoAgenda, setVersaoAgenda] = useState(0)
  const [fluxo, setFluxo] = useState<Fluxo | null>(null)

  const recarregar = useCallback(async () => {
    try {
      const [p, a, c, pr, ac, acc, cap, t] = await Promise.all([
        ok(supabase.from('profiles').select('id,nome,email').eq('id', userId).maybeSingle()),
        ok(supabase.from('areas').select('id,nome').order('nome')),
        ok(supabase.from('contextos').select('id,nome,cor').order('nome')),
        ok(supabase.from('projetos').select('*').order('created_at', { ascending: false })),
        ok(supabase.from('acoes').select('*').order('created_at', { ascending: true })),
        ok(supabase.from('acao_contextos').select('acao_id,contexto_id')),
        ok(supabase.from('capturas').select('id,texto,created_at').order('created_at', { ascending: true })),
        ok(supabase.from('template_semanal').select('id,dia_semana,hora_inicio,hora_fim,contexto_id')),
      ])
      setPerfil(p as Perfil | null)
      setAreas(a as Area[])
      setContextos(c as Contexto[])
      setProjetos(pr as Projeto[])
      setAcoes(ac as Acao[])
      setAcaoContextos(acc as AcaoContexto[])
      setCapturas(cap as Captura[])
      setTemplate(t as BlocoTemplate[])
      setErro(null)
    } catch (e) {
      setErro(mensagemErro(e))
    } finally {
      setCarregando(false)
    }
  }, [userId])

  useEffect(() => {
    void recarregar()
    const aoVoltar = () => { if (document.visibilityState === 'visible') void recarregar() }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [recarregar])

  const invalidarAgenda = useCallback(() => setVersaoAgenda((v) => v + 1), [])

  const contextosDaAcao = useCallback(
    (acaoId: string) => acaoContextos.filter((x) => x.acao_id === acaoId).map((x) => x.contexto_id),
    [acaoContextos],
  )

  const api = useMemo<Api>(() => {
    const depois = async () => { await recarregar(); invalidarAgenda() }

    const sincronizarContextos = async (acaoId: string, ids: string[]) => {
      await ok(supabase.from('acao_contextos').delete().eq('acao_id', acaoId))
      if (ids.length) {
        await ok(supabase.from('acao_contextos').insert(ids.map((contexto_id) => ({ acao_id: acaoId, contexto_id }))))
      }
    }

    return {
      adicionarCaptura: async (texto) => {
        await ok(supabase.from('capturas').insert({ texto: texto.trim() }))
        await recarregar()
      },
      removerCaptura: async (id) => {
        await ok(supabase.from('capturas').delete().eq('id', id))
        await recarregar()
      },
      atualizarCaptura: async (id, texto) => {
        await ok(supabase.from('capturas').update({ texto: texto.trim() }).eq('id', id))
        await recarregar()
      },
      ajustarCobranca: async (id, data) => {
        await ok(supabase.from('acoes').update({ cobrar_em: data }).eq('id', id))
        await recarregar()
      },

      salvarAcao: async (form, id) => {
        const agendada = form.status === 'agendada'
        const porDia = agendada && form.tipo_agenda === 'dia'
        const porHorario = agendada && form.tipo_agenda === 'horario'
        if (porHorario && !form.inicio) throw new Error('Informe o dia e a hora para agendar.')
        if (porDia && !form.dia) throw new Error('Escolha o dia da ação.')
        const inicio = porHorario ? deInputLocal(form.inicio) : null
        let fim = porHorario && form.fim ? deInputLocal(form.fim) : inicio !== null ? inicio + HORA : null
        if (inicio !== null && fim !== null && fim <= inicio) fim = inicio + HORA
        const linha = {
          titulo: form.titulo.trim() || 'À definir',
          projeto_id: form.projeto_id,
          area_id: form.area_id,
          status: form.status,
          delegada_para: form.status === 'delegada' ? nuloSeVazio(form.delegada_para) : null,
          cobrar_em: form.status === 'delegada' ? nuloSeVazio(form.cobrar_em) : null,
          prazo: nuloSeVazio(form.prazo),
          inicio: inicio !== null ? new Date(inicio).toISOString() : null,
          fim: fim !== null ? new Date(fim).toISOString() : null,
          dia_agendado: porDia ? form.dia : null,
          notas: nuloSeVazio(form.notas),
        }
        let acaoId = id
        if (id) await ok(supabase.from('acoes').update(linha).eq('id', id))
        else acaoId = (await ok(supabase.from('acoes').insert(linha).select('id').single()))?.id
        if (!acaoId) throw new Error('Não foi possível salvar a ação.')
        await sincronizarContextos(acaoId, form.contextos)
        await depois()
        return acaoId
      },
      concluirAcao: async (acao) => {
        await ok(supabase.from('acoes').update({ concluida_em: new Date().toISOString() }).eq('id', acao.id))
        await depois()
      },
      reabrirAcao: async (id) => {
        await ok(supabase.from('acoes').update({ concluida_em: null }).eq('id', id))
        await depois()
      },
      excluirAcao: async (id) => {
        await ok(supabase.from('acoes').delete().eq('id', id))
        await depois()
      },

      salvarProjeto: async (form, id) => {
        const linha = {
          titulo: form.titulo.trim(),
          area_id: form.area_id,
          prazo: nuloSeVazio(form.prazo),
          situacao: form.situacao,
          fase: form.situacao === 'ativo' ? nuloSeVazio(form.fase) : null,
          estagio: form.situacao === 'futuro' ? (nuloSeVazio(form.estagio) ?? 'Desejável') : null,
          lembrete_em: form.situacao === 'futuro' ? nuloSeVazio(form.lembrete_em) : null,
          notas: nuloSeVazio(form.notas),
        }
        if (!linha.titulo) throw new Error('Dê um título ao projeto.')
        let projetoId = id
        if (id) await ok(supabase.from('projetos').update(linha).eq('id', id))
        else projetoId = (await ok(supabase.from('projetos').insert(linha).select('id').single()))?.id
        if (!projetoId) throw new Error('Não foi possível salvar o projeto.')
        await depois()
        return projetoId
      },
      finalizarProjeto: async (id) => {
        await ok(supabase.from('projetos').update({ situacao: 'concluido', concluido_em: new Date().toISOString() }).eq('id', id))
        await depois()
      },
      pausarProjeto: async (id) => {
        await ok(supabase.from('projetos').update({ situacao: 'futuro', estagio: 'Desejável', fase: null }).eq('id', id))
        await depois()
      },
      ativarProjeto: async (id) => {
        await ok(supabase.from('projetos').update({ situacao: 'ativo', estagio: null, lembrete_em: null }).eq('id', id))
        await depois()
      },
      reabrirProjeto: async (id) => {
        await ok(supabase.from('projetos').update({ situacao: 'ativo', concluido_em: null }).eq('id', id))
        await depois()
      },
      excluirProjeto: async (id) => {
        await ok(supabase.from('projetos').delete().eq('id', id))
        await depois()
      },
      adiarLembrete: async (id, novaData) => {
        await ok(supabase.from('projetos').update({ lembrete_em: novaData }).eq('id', id))
        await recarregar()
      },

      salvarArea: async (nome, id) => {
        if (id) await ok(supabase.from('areas').update({ nome: nome.trim() }).eq('id', id))
        else await ok(supabase.from('areas').insert({ nome: nome.trim() }))
        await recarregar()
      },
      excluirArea: async (id) => {
        await ok(supabase.from('areas').delete().eq('id', id))
        await recarregar()
      },
      salvarContexto: async (nome, cor, id) => {
        const n = nome.trim().startsWith('@') ? nome.trim() : `@${nome.trim()}`
        if (id) await ok(supabase.from('contextos').update({ nome: n, cor }).eq('id', id))
        else await ok(supabase.from('contextos').insert({ nome: n, cor }))
        await depois()
      },
      excluirContexto: async (id) => {
        await ok(supabase.from('contextos').delete().eq('id', id))
        await depois()
      },
      salvarNome: async (nome) => {
        await ok(supabase.from('profiles').update({ nome: nome.trim() }).eq('id', userId))
        await recarregar()
      },
    }
  }, [recarregar, invalidarAgenda, userId])

  const valor: Dados = {
    carregando, erro, perfil, areas, contextos, projetos, acoes, acaoContextos, capturas, template,
    versaoAgenda, fluxo, setFluxo, recarregar, invalidarAgenda, contextosDaAcao, api,
  }
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>
}

export function useDados(): Dados {
  const c = useContext(Ctx)
  if (!c) throw new Error('useDados fora do DadosProvider')
  return c
}
