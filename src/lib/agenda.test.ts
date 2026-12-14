import { describe, expect, it } from 'vitest'
import { recortar, segmentosDoDia, mesclarAdjacentes, contextoNoInstante, type DadosAgenda } from './agenda'
import { instanteDe, diaSemana, horaDe, dataISO, somarDias, paraInputLocal, deInputLocal } from './datas'

const b = (inicio: number, fim: number) => ({ inicio, fim, contextoId: 'c' })

describe('recortar', () => {
  it('mantém o bloco quando não há sobreposição', () => {
    expect(recortar([b(10, 20)], [{ inicio: 30, fim: 40 }])).toEqual([b(10, 20)])
  })
  it('divide o bloco quando o evento fica no meio', () => {
    expect(recortar([b(10, 30)], [{ inicio: 15, fim: 20 }])).toEqual([b(10, 15), b(20, 30)])
  })
  it('corta o começo do bloco', () => {
    expect(recortar([b(10, 30)], [{ inicio: 5, fim: 15 }])).toEqual([b(15, 30)])
  })
  it('corta o fim do bloco', () => {
    expect(recortar([b(10, 30)], [{ inicio: 25, fim: 40 }])).toEqual([b(10, 25)])
  })
  it('remove o bloco quando o evento o cobre por inteiro', () => {
    expect(recortar([b(10, 30)], [{ inicio: 0, fim: 50 }])).toEqual([])
  })
  it('trata vários eventos no mesmo bloco', () => {
    const r = recortar([b(0, 100)], [{ inicio: 60, fim: 70 }, { inicio: 10, fim: 20 }])
    expect(r).toEqual([b(0, 10), b(20, 60), b(70, 100)])
  })
  it('eventos adjacentes não deixam sobra e não geram trechos vazios', () => {
    const r = recortar([b(0, 30)], [{ inicio: 0, fim: 10 }, { inicio: 10, fim: 30 }])
    expect(r).toEqual([])
  })
  it('evento que encosta na borda não altera o bloco', () => {
    expect(recortar([b(10, 20)], [{ inicio: 20, fim: 30 }])).toEqual([b(10, 20)])
  })
  it('ignora intervalos vazios', () => {
    expect(recortar([b(10, 20)], [{ inicio: 15, fim: 15 }])).toEqual([b(10, 20)])
  })
})

describe('datas (fuso de São Paulo)', () => {
  it('converte horário de parede em instante UTC (UTC-3)', () => {
    expect(new Date(instanteDe('2026-12-14', '09:00')).toISOString()).toBe('2026-12-14T12:00:00.000Z')
  })
  it('ida e volta mantém a hora local', () => {
    const ms = instanteDe('2026-03-02', '23:30')
    expect(horaDe(ms)).toBe('23:30')
    expect(dataISO(ms)).toBe('2026-03-02')
  })
  it('hora perto da meia-noite UTC continua no dia certo em São Paulo', () => {
    expect(dataISO(Date.parse('2026-12-14T02:00:00Z'))).toBe('2026-12-13')
  })
  it('dia da semana e soma de dias', () => {
    expect(diaSemana('2026-12-13')).toBe(0)
    expect(somarDias('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('input datetime-local faz ida e volta', () => {
    const ms = deInputLocal('2026-12-13T08:15')
    expect(paraInputLocal(ms)).toBe('2026-12-13T08:15')
  })
})

describe('segmentosDoDia', () => {
  const dia = '2026-12-14' // segunda-feira
  const base: DadosAgenda = {
    template: [{ id: 't1', dia_semana: 1, hora_inicio: '14:00:00', hora_fim: '18:00:00', contexto_id: 'trab' }],
    diasPersonalizados: [],
    blocosDia: [],
    ocupacoes: [],
    diaTodo: [],
  }

  it('usa o template do dia da semana', () => {
    const s = segmentosDoDia(dia, base)
    expect(s).toHaveLength(1)
    expect(horaDe(s[0].inicio)).toBe('14:00')
    expect(horaDe(s[0].fim)).toBe('18:00')
  })
  it('não usa o template de outro dia da semana', () => {
    expect(segmentosDoDia('2026-12-15', base)).toEqual([])
  })
  it('compromisso no meio divide o bloco em dois', () => {
    const ocupacoes = [{ id: 'e', titulo: 'Dentista', tipo: 'compromisso' as const, inicio: instanteDe(dia, '15:00'), fim: instanteDe(dia, '16:00') }]
    const s = segmentosDoDia(dia, { ...base, ocupacoes })
    expect(s.map((x) => `${horaDe(x.inicio)}-${horaDe(x.fim)}`)).toEqual(['14:00-15:00', '16:00-18:00'])
  })
  it('dia personalizado substitui o template, mesmo vazio', () => {
    const vazio = segmentosDoDia(dia, { ...base, diasPersonalizados: [dia] })
    expect(vazio).toEqual([])
    const comBloco = segmentosDoDia(dia, {
      ...base,
      diasPersonalizados: [dia],
      blocosDia: [{ id: 'b1', data: dia, hora_inicio: '08:00:00', hora_fim: '10:00:00', contexto_id: 'fac' }],
    })
    expect(comBloco.map((x) => x.contextoId)).toEqual(['fac'])
  })
})

describe('contexto atual', () => {
  it('une blocos vizinhos do mesmo contexto e encontra o vigente', () => {
    const segs = [
      { inicio: 100, fim: 200, contextoId: 'a' },
      { inicio: 200, fim: 300, contextoId: 'a' },
      { inicio: 300, fim: 400, contextoId: 'b' },
    ]
    expect(mesclarAdjacentes(segs)).toHaveLength(2)
    expect(contextoNoInstante(segs, 250)).toEqual({ inicio: 100, fim: 300, contextoId: 'a' })
    expect(contextoNoInstante(segs, 450)).toBeUndefined()
  })
})
