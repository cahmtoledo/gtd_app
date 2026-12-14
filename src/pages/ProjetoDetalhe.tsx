import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useDados } from '../hooks/useDados'
import { Botao, Cartao, Chip, Icone, Titulo, Vazio, Erro } from '../components/ui'
import { ModalAcao, ModalProjeto } from '../components/Formularios'
import { LinhaAcao } from '../components/LinhaAcao'
import { ChipPrazo } from '../components/ChipPrazo'
import { Markdown } from '../components/Markdown'
import { formatarData } from '../lib/datas'
import { mensagemErro } from '../lib/supabase'
import type { Acao } from '../types'

export default function ProjetoDetalhe() {
  const { id } = useParams()
  const nav = useNavigate()
  const { projetos, acoes, areas, api, setFluxo } = useDados()
  const [editandoProjeto, setEditandoProjeto] = useState(false)
  const [novaAcao, setNovaAcao] = useState(false)
  const [acaoEditando, setAcaoEditando] = useState<Acao | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const projeto = projetos.find((p) => p.id === id)
  if (!projeto) return <Vazio titulo="Projeto não encontrado"><Link className="underline" to="/projetos">Voltar aos projetos</Link></Vazio>

  const area = areas.find((a) => a.id === projeto.area_id)
  const doProjeto = acoes.filter((a) => a.projeto_id === projeto.id)
  const abertas = doProjeto.filter((a) => !a.concluida_em)
  const feitas = doProjeto.filter((a) => a.concluida_em)

  async function executar(fn: () => Promise<void>, depois?: () => void) {
    try { setErro(null); await fn(); depois?.() } catch (e) { setErro(mensagemErro(e)) }
  }

  const finalizar = () => executar(() => api.finalizarProjeto(projeto.id), () => nav('/projetos'))
  const pausar = () => executar(() => api.pausarProjeto(projeto.id), () => nav('/projetos'))
  const ativar = () => executar(async () => { await api.ativarProjeto(projeto.id); setFluxo({ tipo: 'ativacao', projetoId: projeto.id }) })
  const excluir = () => {
    if (!window.confirm('Excluir este projeto e todas as suas ações? Isso não pode ser desfeito.')) return
    void executar(() => api.excluirProjeto(projeto.id), () => nav('/projetos'))
  }

  return (
    <>
      <Link to="/projetos" className="mb-3 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-petroleo-700">
        <Icone nome="esquerda" className="h-4 w-4" />Projetos
      </Link>
      <Titulo acao={<Botao variante="secundario" onClick={() => setEditandoProjeto(true)}><Icone nome="editar" className="h-4 w-4" />Editar</Botao>}>
        {projeto.titulo}
      </Titulo>

      <div className="mb-5 flex flex-wrap gap-1.5">
        {area && <Chip>{area.nome}</Chip>}
        {projeto.fase && <Chip>{projeto.fase}</Chip>}
        {projeto.estagio && <Chip>{projeto.estagio}</Chip>}
        {projeto.prazo && (projeto.situacao === 'concluido' ? <Chip>Prazo {formatarData(projeto.prazo)}</Chip> : <ChipPrazo prazo={projeto.prazo} />)}
        {projeto.lembrete_em && <Chip>Lembrar em {formatarData(projeto.lembrete_em)}</Chip>}
        {projeto.situacao === 'concluido' && <Chip className="!bg-petroleo-50 !text-petroleo-700">Concluído</Chip>}
      </div>

      {projeto.notas && <Cartao className="mb-5"><Markdown texto={projeto.notas} /></Cartao>}

      {erro && <div className="mb-4"><Erro texto={erro} /></div>}

      {projeto.situacao === 'ativo' && (
        <>
          <section className="mb-6">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-suave">Próximas ações ({abertas.length})</h2>
              <Botao variante="fantasma" onClick={() => setNovaAcao(true)}><Icone nome="mais" className="h-4 w-4" />Adicionar</Botao>
            </div>
            {abertas.length === 0 ? (
              <div className="rounded-2xl border border-ambar-700/20 bg-ambar-50 p-4">
                <p className="font-semibold text-ambar-700">Este projeto está sem próxima ação.</p>
                <p className="mt-1 text-sm text-ambar-700">Defina o próximo passo concreto ou finalize o projeto.</p>
                <Botao className="mt-3" onClick={() => setNovaAcao(true)}>Criar próxima ação</Botao>
              </div>
            ) : (
              <ul className="space-y-2">{abertas.map((a) => <LinhaAcao key={a.id} acao={a} aoEditar={setAcaoEditando} mostrarProjeto={false} />)}</ul>
            )}
          </section>
          <div className="flex flex-wrap gap-2">
            <Botao onClick={finalizar}><Icone nome="check" className="h-4 w-4" />Finalizar projeto</Botao>
            <Botao variante="secundario" onClick={pausar}>Mover para “Para depois”</Botao>
            <Botao variante="perigo" onClick={excluir} className="ml-auto">Excluir</Botao>
          </div>
        </>
      )}

      {projeto.situacao === 'futuro' && (
        <div className="flex flex-wrap gap-2">
          <Botao onClick={ativar}>Ativar projeto</Botao>
          <Botao variante="perigo" onClick={excluir} className="ml-auto">Excluir</Botao>
        </div>
      )}

      {projeto.situacao === 'concluido' && (
        <div className="flex flex-wrap gap-2">
          <Botao variante="secundario" onClick={() => executar(() => api.reabrirProjeto(projeto.id))}>Reabrir projeto</Botao>
          <Botao variante="perigo" onClick={excluir} className="ml-auto">Excluir</Botao>
        </div>
      )}

      {feitas.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold text-suave">Concluídas recentemente ({feitas.length})</h2>
          <ul className="space-y-1.5 text-sm text-suave">
            {feitas.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-white/60 px-3 py-2">
                <span className="line-through">{a.titulo}</span>
                <button type="button" className="min-h-11 px-2 font-semibold text-petroleo-700" onClick={() => executar(() => api.reabrirAcao(a.id))}>Reabrir</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ModalProjeto aberto={editandoProjeto} aoFechar={() => setEditandoProjeto(false)} projeto={projeto} />
      <ModalAcao aberto={novaAcao} aoFechar={() => setNovaAcao(false)} projetoFixo={projeto.id} />
      <ModalAcao aberto={acaoEditando !== null} acao={acaoEditando ?? undefined} aoFechar={() => setAcaoEditando(null)} projetoFixo={projeto.id} />
    </>
  )
}
