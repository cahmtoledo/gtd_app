export type Situacao = 'ativo' | 'futuro' | 'concluido'
export type Fase = 'Organização' | 'Desenvolvimento' | 'Revisão' | 'Divulgação'
export type Estagio = 'Devaneio' | 'Desejável' | 'Projeto Futuro'
export type StatusAcao = 'livre' | 'agendada' | 'delegada' | 'bloqueada'

export const FASES: Fase[] = ['Organização', 'Desenvolvimento', 'Revisão', 'Divulgação']
export const ESTAGIOS: Estagio[] = ['Devaneio', 'Desejável', 'Projeto Futuro']
export const STATUS_ACAO: { valor: StatusAcao; rotulo: string }[] = [
  { valor: 'livre', rotulo: 'Livre' },
  { valor: 'agendada', rotulo: 'Agendada' },
  { valor: 'delegada', rotulo: 'Delegada' },
  { valor: 'bloqueada', rotulo: 'Bloqueada' },
]

export interface Perfil { id: string; nome: string; email: string }
export interface Area { id: string; nome: string }
export interface Contexto { id: string; nome: string; cor: string }
export interface Captura { id: string; texto: string; created_at: string }

export interface Projeto {
  id: string
  titulo: string
  area_id: string | null
  prazo: string | null
  situacao: Situacao
  fase: Fase | null
  estagio: Estagio | null
  lembrete_em: string | null
  iniciado_em: string
  concluido_em: string | null
  notas: string | null
}

export interface Acao {
  id: string
  titulo: string
  projeto_id: string | null
  area_id: string | null
  status: StatusAcao
  delegada_para: string | null
  inicio: string | null
  fim: string | null
  concluida_em: string | null
  created_at: string
  prazo: string | null
  cobrar_em: string | null
  dia_agendado: string | null
  notas: string | null
}

export interface AcaoContexto { acao_id: string; contexto_id: string }

export interface BlocoTemplate { id: string; dia_semana: number; hora_inicio: string; hora_fim: string; contexto_id: string }
export interface BlocoDia { id: string; data: string; hora_inicio: string; hora_fim: string; contexto_id: string }
export interface Compromisso { id: string; titulo: string; inicio: string; fim: string; notas: string | null }
export interface ContadorAcoes { id: string; projeto_id: string | null; ano: number; total: number }

export interface AgendaOutraResposta {
  nome: string
  contextos: Contexto[]
  template: BlocoTemplate[]
  dias_personalizados: string[]
  blocos_dia: BlocoDia[]
  compromissos: { id: string; titulo: string; inicio: string; fim: string }[]
  agendadas: { id: string; titulo: string; inicio: string; fim: string | null }[]
  agendadas_dia: { id: string; titulo: string; dia: string }[]
}
