// Cor de proximidade de prazos: a partir de 14 dias antes, um vermelho que satura aos poucos;
// vermelho escuro quando o prazo já passou.
import { diasEntre } from './datas'

export interface EstiloPrazo {
  fundo: string
  texto: string
  vencido: boolean
}

export const JANELA_DIAS = 14

function hslParaRgb(h: number, s: number, l: number): [number, number, number] {
  const S = s / 100
  const L = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = S * Math.min(L, 1 - L)
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]
}

function luminancia([r, g, b]: [number, number, number]): number {
  const c = [r, g, b].map((v) => {
    const x = v / 255
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}

export function contraste(a: [number, number, number], b: [number, number, number]): number {
  const [la, lb] = [luminancia(a), luminancia(b)]
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

const BRANCO: [number, number, number] = [255, 255, 255]
const ESCURO: [number, number, number] = [21, 2, 0]
const hex = ([r, g, b]: [number, number, number]) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`

/** `null` quando o prazo ainda está longe (mais de 14 dias) ou não existe. */
export function estiloPrazo(prazo: string | null, hoje: string): EstiloPrazo | null {
  if (!prazo) return null
  const dias = diasEntre(hoje, prazo)
  if (dias > JANELA_DIAS) return null
  if (dias < 0) return { fundo: '#7f1d1d', texto: '#ffffff', vencido: true }
  const t = 1 - dias / JANELA_DIAS // 0 a 14 dias do prazo; 1 no dia do prazo
  const rgb = hslParaRgb(0, 45 + 45 * t, 92 - 48 * t)
  const texto = contraste(rgb, BRANCO) >= contraste(rgb, ESCURO) ? BRANCO : ESCURO
  return { fundo: hex(rgb), texto: hex(texto), vencido: false }
}

/** Texto curto: "faltam 3 d", "é hoje", "venceu há 2 d". */
export function descreverPrazo(prazo: string, hoje: string): string {
  const dias = diasEntre(hoje, prazo)
  if (dias < 0) return `venceu há ${-dias} d`
  if (dias === 0) return 'é hoje'
  if (dias === 1) return 'é amanhã'
  return `faltam ${dias} d`
}
