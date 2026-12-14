import { describe, expect, it } from 'vitest'
import { separarCaptura } from './captura'

describe('separarCaptura', () => {
  it('texto de uma linha vira só título', () => {
    expect(separarCaptura('Comprar café')).toEqual({ titulo: 'Comprar café', resto: '' })
  })
  it('usa a primeira linha como título e o resto como notas', () => {
    expect(separarCaptura('# Viagem\n\n- passagem\n- hotel')).toEqual({ titulo: 'Viagem', resto: '- passagem\n- hotel' })
  })
  it('remove marcas de Markdown do título', () => {
    expect(separarCaptura('- [ ] **Ligar** para o banco').titulo).toBe('Ligar para o banco')
  })
  it('ignora linhas vazias no começo', () => {
    expect(separarCaptura('\n\n  Ideia\nmais um pouco')).toEqual({ titulo: 'Ideia', resto: 'mais um pouco' })
  })
  it('texto vazio', () => {
    expect(separarCaptura('   ')).toEqual({ titulo: '', resto: '' })
  })
})
