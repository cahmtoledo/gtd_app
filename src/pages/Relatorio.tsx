import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../hooks/useDados'
import { useContadores } from '../hooks/useContadores'
import { Botao, Carregando, Cartao, Erro, Icone, Titulo, Vazio } from '../components/ui'
import { dataISO } from '../lib/datas'

export default function Relatorio() {
  const { projetos, areas, perfil } = useDados()
  const { contadores, carregando, erro } = useContadores()
  const anoAtual = Number(dataISO().slice(0, 4))
  const [ano, setAno] = useState(anoAtual)

  const anos = useMemo(() => {
    const s = new Set<number>([anoAtual])
    contadores.forEach((c) => s.add(c.ano))
    projetos.forEach((p) => { if (p.concluido_em) s.add(Number(dataISO(Date.parse(p.concluido_em)).slice(0, 4))) })
    return [...s].sort((a, b) => b - a)
  }, [contadores, projetos, anoAtual])

  const dados = useMemo(() => {
    const doAno = projetos.filter((p) => p.situacao === 'concluido' && p.concluido_em && Number(dataISO(Date.parse(p.concluido_em)).slice(0, 4)) === ano)
    const acoesDo = (id: string) => contadores.filter((c) => c.projeto_id === id && c.ano === ano).reduce((s, c) => s + c.total, 0)
    const grupos = new Map<string, { projeto: string; acoes: number }[]>()
    for (const p of doAno) {
      const nome = areas.find((a) => a.id === p.area_id)?.nome ?? 'Sem área'
      grupos.set(nome, [...(grupos.get(nome) ?? []), { projeto: p.titulo, acoes: acoesDo(p.id) }])
    }
    const totalAcoes = contadores.filter((c) => c.ano === ano).reduce((s, c) => s + c.total, 0)
    return { grupos: [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b)), totalProjetos: doAno.length, totalAcoes }
  }, [projetos, contadores, areas, ano])

  return (
    <>
      <Link to="/historico" className="nao-imprimir mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-petroleo-700">
        <Icone nome="esquerda" className="h-4 w-4" />Histórico
      </Link>
      <Titulo acao={<Botao className="nao-imprimir" variante="secundario" onClick={() => window.print()}>Imprimir ou salvar PDF</Botao>}>Relatório do ano</Titulo>

      <div className="nao-imprimir mb-5 max-w-40">
        <label className="rotulo" htmlFor="ano">Ano</label>
        <select id="ano" className="campo" value={ano} onChange={(e) => setAno(Number(e.target.value))}>
          {anos.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>

      {carregando ? <Carregando /> : erro ? <Erro texto={erro} /> : (
        <>
          <p className="mb-4 hidden print:block">{perfil?.nome} — {ano}</p>
          <div className="mb-6 grid grid-cols-2 gap-3">
            <Cartao><p className="text-3xl font-extrabold text-petroleo-700">{dados.totalProjetos}</p><p className="text-sm text-suave">{dados.totalProjetos === 1 ? 'projeto concluído' : 'projetos concluídos'}</p></Cartao>
            <Cartao><p className="text-3xl font-extrabold text-petroleo-700">{dados.totalAcoes}</p><p className="text-sm text-suave">{dados.totalAcoes === 1 ? 'ação concluída' : 'ações concluídas'}</p></Cartao>
          </div>

          {dados.grupos.length === 0 ? <Vazio titulo={`Nenhum projeto concluído em ${ano}`} /> : (
            <div className="space-y-4">
              {dados.grupos.map(([area, itens]) => (
                <Cartao key={area} className="break-inside-avoid">
                  <h2 className="mb-2 font-bold">{area} <span className="font-medium text-suave">({itens.length})</span></h2>
                  <ul className="divide-y divide-linha">
                    {itens.map((i, idx) => (
                      <li key={idx} className="flex items-baseline justify-between gap-3 py-2">
                        <span>{i.projeto}</span>
                        <span className="shrink-0 text-sm text-suave">{i.acoes} {i.acoes === 1 ? 'ação' : 'ações'}</span>
                      </li>
                    ))}
                  </ul>
                </Cartao>
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}
