// Lógica pura da agenda: blocos de contexto (template ou ajuste do dia) menos
// compromissos e ações agendadas. O recorte é calculado na hora de exibir.
import { fimDoDia, inicioDoDia, diaSemana, instanteDe, MIN, HORA } from './datas'

export interface Intervalo { inicio: number; fim: number }
export interface Segmento extends Intervalo { contextoId: string }

export interface Ocupacao extends Intervalo {
  id: string
  titulo: string
  tipo: 'compromisso' | 'acao'
}

/** Ação agendada para um dia, sem horário definido (não recorta blocos de contexto). */
export interface DiaTodo { id: string; titulo: string; dia: string }

export interface DadosAgenda {
  template: { id: string; dia_semana: number; hora_inicio: string; hora_fim: string; contexto_id: string }[]
  diasPersonalizados: string[]
  blocosDia: { id: string; data: string; hora_inicio: string; hora_fim: string; contexto_id: string }[]
  ocupacoes: Ocupacao[]
  diaTodo: DiaTodo[]
}

/** Remove de cada bloco os trechos cobertos por intervalos ocupados (divide ao meio quando preciso). */
export function recortar<T extends Intervalo>(blocos: T[], ocupados: Intervalo[]): T[] {
  const ord = ocupados.filter((o) => o.fim > o.inicio).sort((a, b) => a.inicio - b.inicio)
  const saida: T[] = []
  for (const bloco of blocos) {
    let partes: Intervalo[] = [{ inicio: bloco.inicio, fim: bloco.fim }]
    for (const o of ord) {
      const novas: Intervalo[] = []
      for (const p of partes) {
        if (o.fim <= p.inicio || o.inicio >= p.fim) { novas.push(p); continue }
        if (o.inicio > p.inicio) novas.push({ inicio: p.inicio, fim: o.inicio })
        if (o.fim < p.fim) novas.push({ inicio: o.fim, fim: p.fim })
      }
      partes = novas
    }
    for (const p of partes) saida.push({ ...bloco, inicio: p.inicio, fim: p.fim })
  }
  return saida.sort((a, b) => a.inicio - b.inicio)
}

/** Blocos "crus" do dia: ajuste do dia se existir, senão o template da semana. */
export function blocosDoDia(iso: string, dados: DadosAgenda): (Segmento & { origemId: string })[] {
  const personalizado = dados.diasPersonalizados.includes(iso)
  const fonte = personalizado
    ? dados.blocosDia.filter((b) => b.data === iso)
    : dados.template.filter((b) => b.dia_semana === diaSemana(iso))
  return fonte
    .map((b) => ({
      origemId: b.id,
      contextoId: b.contexto_id,
      inicio: instanteDe(iso, b.hora_inicio),
      fim: instanteDe(iso, b.hora_fim),
    }))
    .sort((a, b) => a.inicio - b.inicio)
}

/** Segmentos livres do dia, já sem sobreposição com compromissos e ações agendadas. */
export function segmentosDoDia(iso: string, dados: DadosAgenda): Segmento[] {
  const cru = blocosDoDia(iso, dados).map(({ origemId: _o, ...s }) => s)
  return recortar(cru, dados.ocupacoes)
}

/** Une segmentos vizinhos do mesmo contexto (ex.: 14–16 + 16–18 vira 14–18). */
export function mesclarAdjacentes(segmentos: Segmento[]): Segmento[] {
  const ord = [...segmentos].sort((a, b) => a.inicio - b.inicio)
  const saida: Segmento[] = []
  for (const s of ord) {
    const ultimo = saida[saida.length - 1]
    if (ultimo && ultimo.contextoId === s.contextoId && s.inicio <= ultimo.fim) {
      ultimo.fim = Math.max(ultimo.fim, s.fim)
    } else saida.push({ ...s })
  }
  return saida
}

export function contextoNoInstante(segmentos: Segmento[], agora: number): Segmento | undefined {
  return mesclarAdjacentes(segmentos).find((s) => s.inicio <= agora && agora < s.fim)
}

export function proximoSegmento(segmentos: Segmento[], agora: number): Segmento | undefined {
  return mesclarAdjacentes(segmentos).find((s) => s.inicio > agora)
}

/** Ocupações que tocam o dia (para recortar blocos e desenhar a linha do tempo). */
export function ocupacoesDoDia(iso: string, ocupacoes: Ocupacao[]): Ocupacao[] {
  const ini = inicioDoDia(iso)
  const fim = fimDoDia(iso)
  return ocupacoes.filter((o) => o.inicio < fim && o.fim > ini)
}

/** Fim padrão de uma ação agendada sem horário final: 1 hora. */
export const fimPadrao = (inicio: number) => inicio + HORA

export const duracaoMin = (i: Intervalo) => Math.round((i.fim - i.inicio) / MIN)
