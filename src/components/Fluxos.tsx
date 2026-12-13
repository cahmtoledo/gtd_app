import { useEffect, useMemo, useState } from 'react'
import { useDados } from '../hooks/useDados'
import { Botao, Chip, Icone, Modal } from './ui'
import { FormAcao } from './Formularios'
import { diasEntre, formatarDataCurta, hojeISO, somarDias } from '../lib/datas'
import { mensagemErro } from '../lib/supabase'

/** Modal global: próxima ação após concluir uma ação de projeto, ou primeira ação ao ativar um projeto. */
export function FluxoProjeto() {
  const { fluxo, setFluxo, projetos, api } = useDados()
  const projeto = projetos.find((p) => p.id === fluxo?.projetoId)
  const [erro, setErro] = useState<string | null>(null)
  const fechar = () => { setFluxo(null); setErro(null) }

  if (!fluxo || !projeto) return null
  const ativacao = fluxo.tipo === 'ativacao'

  async function salvarADefinir() {
    try {
      await api.salvarAcao({ titulo: '', projeto_id: projeto!.id, area_id: null, status: 'livre', delegada_para: '', inicio: '', fim: '', contextos: [] })
      fechar()
    } catch (e) { setErro(mensagemErro(e)) }
  }

  async function finalizar() {
    try {
      await api.finalizarProjeto(projeto!.id)
      fechar()
    } catch (e) { setErro(mensagemErro(e)) }
  }

  return (
    <Modal titulo={ativacao ? 'Primeira ação do projeto' : 'Qual é a próxima ação?'} aberto aoFechar={fechar}>
      <p className="mb-4 text-sm text-suave">
        {ativacao ? 'Projeto ativado: ' : 'Ação concluída em '}
        <strong className="text-tinta">{projeto.titulo}</strong>.
        {ativacao ? ' Defina o primeiro passo concreto ou guarde como “À definir”.' : ' Defina o próximo passo ou finalize o projeto.'}
      </p>
      <FormAcao
        projetoFixo={projeto.id}
        rotuloSalvar="Salvar próxima ação"
        aoSalvar={fechar}
        aoCancelar={fechar}
        esconderExcluir
        extras={
          <>
            <Botao variante="secundario" onClick={salvarADefinir}>Salvar como “À definir”</Botao>
            {!ativacao && <Botao variante="secundario" onClick={finalizar}><Icone nome="check" className="h-4 w-4" />Finalizar projeto</Botao>}
          </>
        }
      />
      {erro && <p role="alert" className="mt-3 text-sm text-perigo-600">{erro}</p>}
    </Modal>
  )
}

const chaveIgnorar = (hoje: string) => `gtd-ignorar-${hoje}`

function lerIgnorados(hoje: string): string[] {
  try { return JSON.parse(localStorage.getItem(chaveIgnorar(hoje)) ?? '[]') as string[] } catch { return [] }
}
function gravarIgnorados(hoje: string, ids: string[]) {
  try { localStorage.setItem(chaveIgnorar(hoje), JSON.stringify(ids)) } catch { /* armazenamento indisponível: segue sem lembrar */ }
}

/** Alerta ao abrir o app: projetos futuros perto do prazo ou com lembrete vencido. */
export function AlertasFuturos() {
  const { projetos, api, setFluxo, carregando } = useDados()
  const hoje = hojeISO()
  const [ignorados, setIgnorados] = useState<string[]>(() => lerIgnorados(hoje))
  const [aberto, setAberto] = useState(true)

  const alertas = useMemo(
    () =>
      projetos.filter((p) => {
        if (p.situacao !== 'futuro' || ignorados.includes(p.id)) return false
        const prazoProximo = p.prazo !== null && diasEntre(hoje, p.prazo) < 14
        const lembreteVencido = p.lembrete_em !== null && p.lembrete_em <= hoje
        return prazoProximo || lembreteVencido
      }),
    [projetos, ignorados, hoje],
  )

  useEffect(() => { if (alertas.length === 0) setAberto(true) }, [alertas.length])
  if (carregando || alertas.length === 0) return null

  const ignorar = (id: string) => {
    const novos = [...ignorados, id]
    setIgnorados(novos)
    gravarIgnorados(hoje, novos)
  }

  async function ativar(id: string) {
    await api.ativarProjeto(id)
    setFluxo({ tipo: 'ativacao', projetoId: id })
  }

  async function adiar(id: string) {
    await api.adiarLembrete(id, somarDias(hoje, 7))
    ignorar(id)
  }

  return (
    <Modal titulo="Hora de ativar?" aberto={aberto} aoFechar={() => setAberto(false)}>
      <p className="mb-4 text-sm text-suave">Estes projetos para depois estão chegando perto da data.</p>
      <ul className="space-y-3">
        {alertas.map((p) => {
          const dias = p.prazo ? diasEntre(hoje, p.prazo) : null
          return (
            <li key={p.id} className="rounded-2xl border border-linha bg-white p-3">
              <p className="font-semibold">{p.titulo}</p>
              <div className="mt-1 flex flex-wrap gap-2">
                {p.prazo && dias !== null && (
                  <Chip className="!bg-ambar-50 !text-ambar-700">
                    Prazo {formatarDataCurta(p.prazo)} · {dias < 0 ? `venceu há ${-dias} d` : dias === 0 ? 'é hoje' : `faltam ${dias} d`}
                  </Chip>
                )}
                {p.lembrete_em && p.lembrete_em <= hoje && <Chip className="!bg-ambar-50 !text-ambar-700">Lembrete de {formatarDataCurta(p.lembrete_em)}</Chip>}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Botao onClick={() => ativar(p.id)}>Ativar agora</Botao>
                <Botao variante="secundario" onClick={() => adiar(p.id)}>Lembrar em 7 dias</Botao>
                <Botao variante="fantasma" onClick={() => ignorar(p.id)}>Ignorar hoje</Botao>
              </div>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
