import { useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useDados } from '../hooks/useDados'
import { useAgendaOutra, useAgendaPropria } from '../hooks/useAgenda'
import { Abas, Botao, Carregando, Cartao, Erro, Icone, Titulo, Vazio } from '../components/ui'
import { FaixaDiaTodo, LinhaDoTempo } from '../components/LinhaDoTempo'
import { AdicionarBloco, LinhaBloco } from '../components/EditorBlocos'
import { ModalAcao, ModalCompromisso } from '../components/Formularios'
import { blocosDoDia, type DiaTodo, type Ocupacao } from '../lib/agenda'
import { cortarHora, diaSemana, formatarDiaExtenso, formatarDataCurta, hojeISO, inicioSemana, nomeDia, nomeDiaCurto, somarDias } from '../lib/datas'
import type { Acao, Compromisso } from '../types'

type Visao = 'dia' | 'semana' | 'template'
const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0]

export default function Calendario() {
  const { acoes, template, contextos, recarregar, invalidarAgenda } = useDados()
  const [visao, setVisao] = useState<Visao>('dia')
  const [dono, setDono] = useState<'minha' | 'outra'>('minha')
  const [dia, setDia] = useState(hojeISO())
  const [compromissoEdit, setCompromissoEdit] = useState<Compromisso | null>(null)
  const [novoCompromisso, setNovoCompromisso] = useState(false)
  const [acaoEdit, setAcaoEdit] = useState<Acao | null>(null)
  const [erro, setErro] = useState<string | null>(null)

  const de = visao === 'semana' ? inicioSemana(dia) : dia
  const ate = visao === 'semana' ? somarDias(de, 6) : dia
  const propria = useAgendaPropria(de, ate)
  const outra = useAgendaOutra(de, ate, true)
  const verOutra = dono === 'outra' && visao !== 'template'
  const agenda = verOutra ? outra : propria
  const nomeOutra = outra.nomeDona ?? 'da outra'

  const passo = visao === 'semana' ? 7 : 1
  const titulo = visao === 'semana' ? `${formatarDataCurta(de)} a ${formatarDataCurta(ate)}` : formatarDiaExtenso(dia)

  function clicarOcupacao(o: Ocupacao) {
    if (verOutra) return
    if (o.tipo === 'compromisso') setCompromissoEdit(propria.compromissos.find((c) => c.id === o.id) ?? null)
    else setAcaoEdit(acoes.find((a) => a.id === o.id) ?? null)
  }

  function clicarDiaTodo(d: DiaTodo) {
    if (!verOutra) setAcaoEdit(acoes.find((a) => a.id === d.id) ?? null)
  }

  async function depoisDeEditar() {
    await recarregar()
    invalidarAgenda()
  }

  return (
    <>
      <Titulo acao={!verOutra && visao !== 'template' && (
        <Botao onClick={() => setNovoCompromisso(true)}><Icone nome="mais" className="h-4 w-4" />Compromisso</Botao>
      )}>Agenda</Titulo>

      <div className="flex flex-wrap items-center gap-x-4">
        <Abas valor={visao} aoMudar={setVisao} opcoes={[{ valor: 'dia', rotulo: 'Dia' }, { valor: 'semana', rotulo: 'Semana' }, { valor: 'template', rotulo: 'Rotina' }]} />
        {visao !== 'template' && (
          <Abas valor={dono} aoMudar={setDono} opcoes={[{ valor: 'minha', rotulo: 'Minha' }, { valor: 'outra', rotulo: `De ${nomeOutra}` }]} />
        )}
      </div>

      {visao !== 'template' && (
        <div className="mb-4 flex items-center gap-2">
          <button type="button" aria-label="Anterior" className="flex h-11 w-11 items-center justify-center rounded-xl border border-linha bg-white" onClick={() => setDia(somarDias(dia, -passo))}><Icone nome="esquerda" /></button>
          <p className="min-w-0 flex-1 text-center font-bold">{titulo}</p>
          <button type="button" aria-label="Próximo" className="flex h-11 w-11 items-center justify-center rounded-xl border border-linha bg-white" onClick={() => setDia(somarDias(dia, passo))}><Icone nome="direita" /></button>
          <Botao variante="secundario" onClick={() => setDia(hojeISO())}>Hoje</Botao>
        </div>
      )}

      {verOutra && !outra.semConta && !outra.carregando && (
        <p className="mb-3 flex items-center gap-2 rounded-xl bg-petroleo-50 px-3 py-2 text-sm text-petroleo-700">
          <Icone nome="olho" className="h-4 w-4" />Você está vendo a agenda de {nomeOutra}, somente leitura.
        </p>
      )}
      {erro && <div className="mb-3"><Erro texto={erro} /></div>}

      {visao === 'template' ? (
        <Rotina contextos={contextos} template={template} aoMudar={depoisDeEditar} aoErro={setErro} />
      ) : agenda.carregando ? <Carregando /> : agenda.erro ? <Erro texto={agenda.erro} /> : verOutra && outra.semConta ? (
        <Vazio titulo="A outra pessoa ainda não criou a conta">Quando ela entrar no app, a agenda aparece aqui.</Vazio>
      ) : visao === 'dia' ? (
        <>
          <FaixaDiaTodo dia={dia} dados={agenda.dados} aoClicar={clicarDiaTodo} />
          <LinhaDoTempo dia={dia} dados={agenda.dados} contextos={agenda.contextos} aoClicarOcupacao={clicarOcupacao} />
          {!verOutra && <BlocosDoDia dia={dia} dados={propria.dados} contextos={contextos} template={template} aoMudar={invalidarAgenda} aoErro={setErro} />}
        </>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-2">
          <div className="grid min-w-[44rem] grid-cols-7 gap-x-1.5">
            {(() => {
              const dias = Array.from({ length: 7 }, (_, i) => somarDias(de, i))
              return (
                <>
                  {dias.map((d) => (
                    <button key={`c-${d}`} type="button" onClick={() => { setDia(d); setVisao('dia') }} className={`mb-1 min-h-11 w-full rounded-lg text-center text-xs font-bold ${d === hojeISO() ? 'bg-petroleo-600 text-white' : 'bg-white text-tinta'}`}>
                      {nomeDiaCurto(diaSemana(d))} {d.slice(8)}
                    </button>
                  ))}
                  {dias.map((d) => <FaixaDiaTodo key={`f-${d}`} dia={d} dados={agenda.dados} compacta aoClicar={clicarDiaTodo} />)}
                  {dias.map((d) => <LinhaDoTempo key={`l-${d}`} dia={d} dados={agenda.dados} contextos={agenda.contextos} compacta aoClicarOcupacao={clicarOcupacao} />)}
                </>
              )
            })()}
          </div>
        </div>
      )}

      <ModalCompromisso aberto={novoCompromisso} aoFechar={() => setNovoCompromisso(false)} diaInicial={dia} />
      <ModalCompromisso aberto={compromissoEdit !== null} compromisso={compromissoEdit ?? undefined} aoFechar={() => setCompromissoEdit(null)} />
      <ModalAcao aberto={acaoEdit !== null} acao={acaoEdit ?? undefined} aoFechar={() => setAcaoEdit(null)} />
    </>
  )
}

/** Blocos de contexto do dia: leitura do template ou edição pontual (sem mexer na rotina semanal). */
function BlocosDoDia({ dia, dados, contextos, template, aoMudar, aoErro }: {
  dia: string
  dados: Parameters<typeof blocosDoDia>[1]
  contextos: ReturnType<typeof useDados>['contextos']
  template: ReturnType<typeof useDados>['template']
  aoMudar: () => void
  aoErro: (e: string | null) => void
}) {
  const personalizado = dados.diasPersonalizados.includes(dia)
  const blocos = blocosDoDia(dia, dados)
  const linhas = useMemo(() => dados.blocosDia.filter((b) => b.data === dia).sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio)), [dados.blocosDia, dia])

  async function personalizar() {
    aoErro(null)
    const a = await supabase.from('dias_personalizados').insert({ data: dia })
    if (a.error) { aoErro(a.error.message); return }
    const copia = template.filter((t) => t.dia_semana === diaSemana(dia)).map((t) => ({ data: dia, hora_inicio: t.hora_inicio, hora_fim: t.hora_fim, contexto_id: t.contexto_id }))
    if (copia.length) {
      const b = await supabase.from('blocos_dia').insert(copia)
      if (b.error) { aoErro(b.error.message); return }
    }
    aoMudar()
  }

  async function restaurar() {
    if (!window.confirm('Voltar este dia para a rotina semanal? Os ajustes feitos nele serão perdidos.')) return
    aoErro(null)
    const a = await supabase.from('blocos_dia').delete().eq('data', dia)
    const b = await supabase.from('dias_personalizados').delete().eq('data', dia)
    const falha = a.error ?? b.error
    if (falha) aoErro(falha.message)
    else aoMudar()
  }

  return (
    <Cartao className="mt-6">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Blocos de contexto deste dia</h2>
        {personalizado
          ? <Botao variante="fantasma" onClick={restaurar}>Restaurar rotina</Botao>
          : <Botao variante="secundario" onClick={personalizar}><Icone nome="editar" className="h-4 w-4" />Ajustar só este dia</Botao>}
      </div>
      {personalizado ? (
        <div className="space-y-2">
          {linhas.length === 0 && <p className="text-sm text-suave">Dia sem blocos. Adicione um abaixo.</p>}
          <ul className="space-y-2">{linhas.map((b) => <LinhaBloco key={b.id} tabela="blocos_dia" bloco={b} contextos={contextos} aoMudar={aoMudar} />)}</ul>
          <AdicionarBloco tabela="blocos_dia" extra={{ data: dia }} contextos={contextos} aoMudar={aoMudar} />
        </div>
      ) : blocos.length === 0 ? (
        <p className="text-sm text-suave">Sem blocos na rotina de {nomeDia(diaSemana(dia)).toLowerCase()}. Monte a rotina na aba “Rotina” ou ajuste só este dia.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {blocos.map((b) => {
            const c = contextos.find((x) => x.id === b.contextoId)
            const bruto = dados.template.find((t) => t.id === b.origemId)
            return (
              <li key={b.origemId} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c?.cor }} />
                <span className="font-semibold">{c?.nome}</span>
                <span className="text-suave">{bruto ? `${cortarHora(bruto.hora_inicio)}–${cortarHora(bruto.hora_fim)}` : ''}</span>
              </li>
            )
          })}
        </ul>
      )}
    </Cartao>
  )
}

/** Template semanal recorrente. */
function Rotina({ contextos, template, aoMudar, aoErro }: {
  contextos: ReturnType<typeof useDados>['contextos']
  template: ReturnType<typeof useDados>['template']
  aoMudar: () => void
  aoErro: (e: string | null) => void
}) {
  const [copiando, setCopiando] = useState<number | null>(null)
  const [destinos, setDestinos] = useState<number[]>([])

  async function copiar(origem: number) {
    if (destinos.length === 0) return
    if (!window.confirm(`Copiar os blocos de ${nomeDia(origem)} para os dias escolhidos? Os blocos atuais desses dias serão substituídos.`)) return
    aoErro(null)
    const fonte = template.filter((t) => t.dia_semana === origem)
    const del = await supabase.from('template_semanal').delete().in('dia_semana', destinos)
    if (del.error) { aoErro(del.error.message); return }
    const novos = destinos.flatMap((d) => fonte.map((t) => ({ dia_semana: d, hora_inicio: t.hora_inicio, hora_fim: t.hora_fim, contexto_id: t.contexto_id })))
    if (novos.length) {
      const ins = await supabase.from('template_semanal').insert(novos)
      if (ins.error) { aoErro(ins.error.message); return }
    }
    setCopiando(null)
    setDestinos([])
    aoMudar()
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-suave">A rotina se repete toda semana. Compromissos e ações agendadas recortam esses blocos automaticamente.</p>
      {ORDEM_SEMANA.map((d) => {
        const blocos = template.filter((t) => t.dia_semana === d).sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio))
        return (
          <Cartao key={d}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">{nomeDia(d)}</h2>
              {blocos.length > 0 && <Botao variante="fantasma" onClick={() => { setCopiando(copiando === d ? null : d); setDestinos([]) }}>Copiar para…</Botao>}
            </div>
            {copiando === d && (
              <div className="mb-3 rounded-xl bg-petroleo-50 p-3">
                <div className="flex flex-wrap gap-2">
                  {ORDEM_SEMANA.filter((x) => x !== d).map((x) => (
                    <button key={x} type="button" aria-pressed={destinos.includes(x)} onClick={() => setDestinos(destinos.includes(x) ? destinos.filter((y) => y !== x) : [...destinos, x])}
                      className={`min-h-10 rounded-full border px-3 text-sm font-semibold ${destinos.includes(x) ? 'border-transparent bg-petroleo-600 text-white' : 'border-linha bg-white'}`}>
                      {nomeDiaCurto(x)}
                    </button>
                  ))}
                </div>
                <Botao className="mt-3" disabled={destinos.length === 0} onClick={() => copiar(d)}>Copiar</Botao>
              </div>
            )}
            <div className="space-y-2">
              <ul className="space-y-2">{blocos.map((b) => <LinhaBloco key={b.id} tabela="template_semanal" bloco={b} contextos={contextos} aoMudar={aoMudar} />)}</ul>
              <AdicionarBloco tabela="template_semanal" extra={{ dia_semana: d }} contextos={contextos} aoMudar={aoMudar} />
            </div>
          </Cartao>
        )
      })}
    </div>
  )
}
