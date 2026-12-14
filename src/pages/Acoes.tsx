import { useMemo, useState } from 'react'
import { useDados } from '../hooks/useDados'
import { useContextoAtual } from '../hooks/useContextoAtual'
import { Botao, Icone, Titulo, Vazio } from '../components/ui'
import { ModalAcao } from '../components/Formularios'
import { LinhaAcao } from '../components/LinhaAcao'
import { areaDaAcao } from '../lib/areas'
import { STATUS_ACAO, type Acao, type StatusAcao } from '../types'

type Grupo = 0 | 1 | 2 | 3

export default function Acoes() {
  const { acoes, projetos, areas, contextos, contextosDaAcao } = useDados()
  const { atual } = useContextoAtual()
  const [fArea, setFArea] = useState('')
  const [fCtx, setFCtx] = useState('')
  const [fProjeto, setFProjeto] = useState('')
  const [fStatus, setFStatus] = useState<StatusAcao | ''>('')
  const [editando, setEditando] = useState<Acao | null>(null)
  const [novo, setNovo] = useState(false)

  const ativos = useMemo(() => new Set(projetos.filter((p) => p.situacao === 'ativo').map((p) => p.id)), [projetos])

  const grupos = useMemo(() => {
    const ctxAtual = atual?.segmento.contextoId
    const grupoDe = (a: Acao): Grupo => {
      if (a.status === 'bloqueada') return 3
      if (a.status === 'delegada') return 2
      return ctxAtual && contextosDaAcao(a.id).includes(ctxAtual) ? 0 : 1
    }
    const filtradas = acoes
      .filter((a) => !a.concluida_em && (!a.projeto_id || ativos.has(a.projeto_id)))
      .filter((a) => !fArea || areaDaAcao(a, projetos) === fArea)
      .filter((a) => !fProjeto || (fProjeto === '_nenhum' ? !a.projeto_id : a.projeto_id === fProjeto))
      .filter((a) => !fStatus || a.status === fStatus)
      .filter((a) => !fCtx || contextosDaAcao(a.id).includes(fCtx))
    const porGrupo: Record<Grupo, Acao[]> = { 0: [], 1: [], 2: [], 3: [] }
    for (const a of filtradas) porGrupo[grupoDe(a)].push(a)
    // Dentro de cada grupo: quem tem data mais próxima (prazo, dia ou horário agendado) vem primeiro
    const chave = (x: Acao) => `${x.prazo ?? x.dia_agendado ?? x.inicio?.slice(0, 10) ?? '9999-12-31'}|${x.inicio ?? ''}|${x.created_at}`
    const ordem = (x: Acao, y: Acao) => chave(x).localeCompare(chave(y))
    for (const g of [0, 1, 2, 3] as Grupo[]) porGrupo[g].sort(ordem)
    return porGrupo
  }, [acoes, projetos, ativos, atual, fArea, fCtx, fProjeto, fStatus, contextosDaAcao])

  const total = grupos[0].length + grupos[1].length + grupos[2].length + grupos[3].length
  const filtrando = Boolean(fArea || fCtx || fProjeto || fStatus)

  const secao = (titulo: string, lista: Acao[]) =>
    lista.length > 0 && (
      <section className="mb-6" key={titulo}>
        <h2 className="mb-2 text-sm font-semibold text-suave">{titulo} ({lista.length})</h2>
        <ul className="space-y-2">{lista.map((a) => <LinhaAcao key={a.id} acao={a} aoEditar={setEditando} />)}</ul>
      </section>
    )

  return (
    <>
      <Titulo acao={<Botao onClick={() => setNovo(true)}><Icone nome="mais" className="h-4 w-4" />Nova ação</Botao>}>Próximas ações</Titulo>

      <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-4">
        <select className="campo" aria-label="Filtrar por área" value={fArea} onChange={(e) => setFArea(e.target.value)}>
          <option value="">Todas as áreas</option>
          {areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
        </select>
        <select className="campo" aria-label="Filtrar por contexto" value={fCtx} onChange={(e) => setFCtx(e.target.value)}>
          <option value="">Todos os contextos</option>
          {contextos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <select className="campo" aria-label="Filtrar por projeto" value={fProjeto} onChange={(e) => setFProjeto(e.target.value)}>
          <option value="">Todos os projetos</option>
          <option value="_nenhum">Ações avulsas</option>
          {projetos.filter((p) => p.situacao === 'ativo').map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
        </select>
        <select className="campo" aria-label="Filtrar por status" value={fStatus} onChange={(e) => setFStatus(e.target.value as StatusAcao | '')}>
          <option value="">Todos os status</option>
          {STATUS_ACAO.map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
        </select>
      </div>

      {total === 0 ? (
        filtrando ? <Vazio titulo="Nenhuma ação com esses filtros">Tire um filtro para ver mais.</Vazio>
          : <Vazio titulo="Nenhuma ação pendente">Capture algo na primeira aba ou crie uma ação agora.</Vazio>
      ) : (
        <>
          {secao(atual?.contexto ? `Agora, em ${atual.contexto.nome}` : 'Agora', grupos[0])}
          {secao(grupos[0].length > 0 ? 'Outras ações' : 'Ações', grupos[1])}
          {secao('Delegadas', grupos[2])}
          {secao('Bloqueadas', grupos[3])}
        </>
      )}

      <ModalAcao aberto={novo} aoFechar={() => setNovo(false)} />
      <ModalAcao aberto={editando !== null} acao={editando ?? undefined} aoFechar={() => setEditando(null)} />
    </>
  )
}
