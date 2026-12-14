import type { Acao, Projeto } from '../types'

/** A área de uma ação é a do projeto, quando o projeto tem uma; senão, a da própria ação. */
export function areaDaAcao(acao: Pick<Acao, 'area_id' | 'projeto_id'>, projetos: Pick<Projeto, 'id' | 'area_id'>[]): string | null {
  const projeto = projetos.find((p) => p.id === acao.projeto_id)
  return projeto?.area_id ?? acao.area_id
}
