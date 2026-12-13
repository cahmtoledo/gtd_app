import { useState } from 'react'
import { useDados } from '../hooks/useDados'
import { Chip, Icone } from './ui'
import { formatarDataHora, formatarDataCurta, horaDe } from '../lib/datas'
import type { Acao } from '../types'

export function useConcluirAcao() {
  const { api, projetos, setFluxo } = useDados()
  return async (acao: Acao) => {
    await api.concluirAcao(acao)
    const projeto = projetos.find((p) => p.id === acao.projeto_id)
    if (projeto && projeto.situacao === 'ativo') setFluxo({ tipo: 'conclusao', projetoId: projeto.id })
  }
}

export function LinhaAcao({ acao, aoEditar, mostrarProjeto = true }: { acao: Acao; aoEditar: (a: Acao) => void; mostrarProjeto?: boolean }) {
  const { projetos, areas, contextos, contextosDaAcao } = useDados()
  const concluir = useConcluirAcao()
  const [concluindo, setConcluindo] = useState(false)

  const projeto = projetos.find((p) => p.id === acao.projeto_id)
  const area = areas.find((a) => a.id === acao.area_id)
  const ctx = contextosDaAcao(acao.id).map((id) => contextos.find((c) => c.id === id)).filter((c) => c !== undefined)
  const pronta = acao.titulo === 'À definir'

  async function marcar() {
    setConcluindo(true)
    try { await concluir(acao) } finally { setConcluindo(false) }
  }

  return (
    <li className="flex items-start gap-1 rounded-2xl border border-linha bg-white pr-2">
      <button
        type="button"
        onClick={marcar}
        disabled={concluindo}
        aria-label={`Concluir: ${acao.titulo}`}
        className="flex h-14 w-14 shrink-0 items-center justify-center"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-petroleo-500 text-transparent transition-colors hover:bg-petroleo-100 hover:text-petroleo-600">
          <Icone nome="check" className="h-3.5 w-3.5" />
        </span>
      </button>
      <button type="button" onClick={() => aoEditar(acao)} className="min-w-0 flex-1 py-3 text-left">
        <p className={`font-semibold leading-snug ${pronta ? 'italic text-suave' : ''}`}>{acao.titulo}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {acao.status === 'agendada' && acao.inicio && (
            <Chip className="!bg-petroleo-50 !text-petroleo-700">
              {formatarDataHora(Date.parse(acao.inicio))}{acao.fim ? `–${horaDe(Date.parse(acao.fim))}` : ''}
            </Chip>
          )}
          {acao.status === 'delegada' && <Chip className="!bg-ambar-50 !text-ambar-700">Delegada{acao.delegada_para ? ` para ${acao.delegada_para}` : ''}</Chip>}
          {acao.status === 'bloqueada' && <Chip className="!bg-perigo-50 !text-perigo-600">Bloqueada</Chip>}
          {ctx.map((c) => <Chip key={c.id} cor={c.cor}>{c.nome}</Chip>)}
          {mostrarProjeto && projeto && <Chip>{projeto.titulo}</Chip>}
          {area && <Chip>{area.nome}</Chip>}
          {projeto?.prazo && <Chip>Prazo do projeto {formatarDataCurta(projeto.prazo)}</Chip>}
        </div>
      </button>
    </li>
  )
}
