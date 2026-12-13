import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../hooks/useDados'
import { useContadores } from '../hooks/useContadores'
import { Abas, Botao, Chip, Titulo, Vazio } from '../components/ui'
import { formatarData, formatarDataHora, MIN } from '../lib/datas'

const QUINZE_DIAS = 15 * 24 * 60 * MIN

export default function Historico() {
  const { acoes, projetos, areas, api } = useDados()
  const { contadores } = useContadores()
  const [aba, setAba] = useState<'acoes' | 'projetos'>('acoes')

  const feitas = acoes.filter((a) => a.concluida_em).sort((a, b) => (b.concluida_em ?? '').localeCompare(a.concluida_em ?? ''))
  const concluidos = projetos.filter((p) => p.situacao === 'concluido').sort((a, b) => (b.concluido_em ?? '').localeCompare(a.concluido_em ?? ''))
  const totalDoProjeto = (id: string) => contadores.filter((c) => c.projeto_id === id).reduce((s, c) => s + c.total, 0)

  return (
    <>
      <Titulo acao={<Link to="/historico/relatorio" className="inline-flex min-h-11 items-center rounded-xl border border-linha bg-white px-4 text-sm font-semibold">Relatório do ano</Link>}>Histórico</Titulo>
      <Abas valor={aba} aoMudar={setAba} opcoes={[{ valor: 'acoes', rotulo: 'Ações (15 dias)' }, { valor: 'projetos', rotulo: 'Projetos concluídos' }]} />

      {aba === 'acoes' ? (
        feitas.length === 0 ? <Vazio titulo="Nada concluído nos últimos 15 dias">As ações concluídas aparecem aqui e saem sozinhas depois de 15 dias. A contagem delas continua valendo no relatório.</Vazio> : (
          <ul className="space-y-2">
            {feitas.map((a) => {
              const restam = Math.max(0, Math.ceil((Date.parse(a.concluida_em as string) + QUINZE_DIAS - Date.now()) / (24 * 60 * MIN)))
              const projeto = projetos.find((p) => p.id === a.projeto_id)
              return (
                <li key={a.id} className="flex items-center gap-2 rounded-2xl border border-linha bg-white p-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium line-through decoration-suave/50">{a.titulo}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Chip>Concluída {formatarDataHora(Date.parse(a.concluida_em as string))}</Chip>
                      {projeto && <Chip>{projeto.titulo}</Chip>}
                      <Chip>{restam === 0 ? 'Sai hoje' : `Sai em ${restam} d`}</Chip>
                    </div>
                  </div>
                  <Botao variante="fantasma" onClick={() => api.reabrirAcao(a.id)}>Reabrir</Botao>
                </li>
              )
            })}
          </ul>
        )
      ) : concluidos.length === 0 ? <Vazio titulo="Nenhum projeto concluído ainda">Quando você finalizar um projeto, ele fica guardado aqui.</Vazio> : (
        <ul className="space-y-2">
          {concluidos.map((p) => {
            const area = areas.find((a) => a.id === p.area_id)
            return (
              <li key={p.id} className="rounded-2xl border border-linha bg-white">
                <Link to={`/projetos/${p.id}`} className="block p-3">
                  <p className="font-semibold">{p.titulo}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {area && <Chip>{area.nome}</Chip>}
                    <Chip>Início {formatarData(p.iniciado_em.slice(0, 10))}</Chip>
                    {p.concluido_em && <Chip>Fim {formatarData(p.concluido_em.slice(0, 10))}</Chip>}
                    {p.prazo && <Chip>Prazo {formatarData(p.prazo)}</Chip>}
                    <Chip>{totalDoProjeto(p.id)} ações concluídas</Chip>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
