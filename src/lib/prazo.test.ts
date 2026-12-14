import { describe, expect, it } from 'vitest'
import { contraste, descreverPrazo, estiloPrazo } from './prazo'
import { somarDias } from './datas'

const hoje = '2026-12-14'

describe('estiloPrazo', () => {
  it('não colore prazos a mais de 14 dias nem ausentes', () => {
    expect(estiloPrazo(somarDias(hoje, 15), hoje)).toBeNull()
    expect(estiloPrazo(null, hoje)).toBeNull()
  })
  it('começa a colorir exatamente 14 dias antes', () => {
    expect(estiloPrazo(somarDias(hoje, 14), hoje)).not.toBeNull()
  })
  it('vermelho escuro quando o prazo já passou', () => {
    const e = estiloPrazo(somarDias(hoje, -1), hoje)
    expect(e).toEqual({ fundo: '#7f1d1d', texto: '#ffffff', vencido: true })
  })
  it('a cor fica mais saturada e mais forte a cada dia que passa', () => {
    const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
    const hsl = (h: string) => {
      const [r, g, b] = rgb(h).map((v) => v / 255)
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const l = (max + min) / 2
      const s = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1))
      return { s, l }
    }
    for (let d = 14; d > 0; d--) {
      const antes = hsl(estiloPrazo(somarDias(hoje, d), hoje)!.fundo)
      const depois = hsl(estiloPrazo(somarDias(hoje, d - 1), hoje)!.fundo)
      expect(depois.s).toBeGreaterThan(antes.s)
      expect(depois.l).toBeLessThan(antes.l)
    }
  })
  it('o texto sempre tem contraste de leitura (4,5:1) em todos os dias', () => {
    for (let d = -3; d <= 14; d++) {
      const e = estiloPrazo(somarDias(hoje, d), hoje)!
      const rgb = (h: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number]
      expect(contraste(rgb(e.fundo), rgb(e.texto))).toBeGreaterThanOrEqual(4.5)
    }
  })
})

describe('descreverPrazo', () => {
  it('descreve em dias', () => {
    expect(descreverPrazo(hoje, hoje)).toBe('é hoje')
    expect(descreverPrazo(somarDias(hoje, 1), hoje)).toBe('é amanhã')
    expect(descreverPrazo(somarDias(hoje, 5), hoje)).toBe('faltam 5 d')
    expect(descreverPrazo(somarDias(hoje, -2), hoje)).toBe('venceu há 2 d')
  })
})
