// Utilitários de data/hora no fuso de São Paulo. Datas "ISO" são strings YYYY-MM-DD;
// instantes são epoch em milissegundos.
export const FUSO = 'America/Sao_Paulo'
export const MIN = 60_000
export const HORA = 60 * MIN

const formatadorPartes = new Intl.DateTimeFormat('en-US', {
  timeZone: FUSO, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
})

function partes(ms: number) {
  const p = formatadorPartes.formatToParts(new Date(ms))
  const g = (t: string) => Number(p.find((x) => x.type === t)?.value)
  return { y: g('year'), mo: g('month'), d: g('day'), h: g('hour'), mi: g('minute'), s: g('second') }
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/** Deslocamento (ms) do fuso de São Paulo em relação ao UTC no instante dado. */
function deslocamento(ms: number): number {
  const p = partes(ms)
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000
}

export function dataISO(ms: number = Date.now()): string {
  const p = partes(ms)
  return `${p.y}-${doisDigitos(p.mo)}-${doisDigitos(p.d)}`
}

export const hojeISO = () => dataISO(Date.now())

export function somarDias(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** 0 = domingo … 6 = sábado */
export function diaSemana(iso: string): number {
  return new Date(`${iso}T00:00:00Z`).getUTCDay()
}

export function inicioSemana(iso: string): string {
  return somarDias(iso, -diaSemana(iso))
}

/** "HH:MM" ou "HH:MM:SS" no dia indicado → instante em ms. */
export function instanteDe(iso: string, hora: string): number {
  const [y, m, d] = iso.split('-').map(Number)
  const [h, mi] = hora.split(':').map(Number)
  const palpite = Date.UTC(y, m - 1, d, h, mi)
  const primeiro = palpite - deslocamento(palpite)
  return palpite - deslocamento(primeiro)
}

export const inicioDoDia = (iso: string) => instanteDe(iso, '00:00')
export const fimDoDia = (iso: string) => instanteDe(somarDias(iso, 1), '00:00')

export function horaDe(ms: number): string {
  const p = partes(ms)
  return `${doisDigitos(p.h)}:${doisDigitos(p.mi)}`
}

export const cortarHora = (hora: string) => hora.slice(0, 5)

/** Valor para <input type="datetime-local"> no fuso de São Paulo. */
export function paraInputLocal(ms: number): string {
  return `${dataISO(ms)}T${horaDe(ms)}`
}

export function deInputLocal(valor: string): number {
  const [d, h] = valor.split('T')
  return instanteDe(d, h)
}

export function minutosDeHora(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

const NOMES_DIA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado']
export const nomeDia = (n: number) => NOMES_DIA[n]
export const nomeDiaCurto = (n: number) => NOMES_DIA[n].slice(0, 3)

export function formatarData(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function formatarDataCurta(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

export function formatarDiaExtenso(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  const meses = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro']
  return `${nomeDia(diaSemana(iso))}, ${d} de ${meses[m - 1]}${y !== partes(Date.now()).y ? ` de ${y}` : ''}`
}

export function formatarDataHora(ms: number): string {
  return `${formatarDataCurta(dataISO(ms))} ${horaDe(ms)}`
}

export function diasEntre(deISO: string, ateISO: string): number {
  return Math.round((Date.parse(`${ateISO}T00:00:00Z`) - Date.parse(`${deISO}T00:00:00Z`)) / 86_400_000)
}
