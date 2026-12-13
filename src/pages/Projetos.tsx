import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDados } from '../hooks/useDados'
import { Abas, Botao, Chip, Icone, Titulo, Vazio } from '../components/ui'
import { ModalProjeto } from '../components/Formularios'
import { formatarData, diasEntre, hojeISO } from '../lib/datas'

export default function Projetos() {
  const { projetos, acoes, areas, api, setFluxo } = useDados()
  const [aba, setAba] = useState<'ativo' | 'futuro'>('ativo')
  const [novo, setNovo] = useState(false)

  const lista = useMemo(() => projetos.filter((p) => p.situacao === aba), [projetos, aba])
  const abertas = (id: string) => acoes.filter((a) => a.projeto_id === id && !a.concluida_em).length
  const hoje = hojeISO()

  async function ativar(id: string) {
    await api.ativarProjeto(id)
    setFluxo({ tipo: 'ativacao', projetoId: id })
  }

  return (
    <>
      <Titulo acao={<Botao onClick={() => setNovo(true)}><Icone nome="mais" className="h-4 w-4" />Novo projeto</Botao>}>Projetos</Titulo>
      <Abas valor={aba} aoMudar={setAba} opcoes={[{ valor: 'ativo', rotulo: 'Ativos' }, { valor: 'futuro', rotulo: 'Para depois' }]} />

      {lista.length === 0 ? (
        aba === 'ativo'
          ? <Vazio titulo="Nenhum projeto ativo">Um projeto é qualquer resultado que precisa de mais de uma ação.</Vazio>
          : <Vazio titulo="Incubadora vazia">Guarde aqui ideias e desejos para outro momento.</Vazio>
      ) : (
        <ul className="space-y-3">
          {lista.map((p) => {
            const area = areas.find((a) => a.id === p.area_id)
            const n = abertas(p.id)
            return (
              <li key={p.id} className="rounded-2xl border border-linha bg-white">
                <Link to={`/projetos/${p.id}`} className="block p-4">
                  <p className="font-semibold leading-snug">{p.titulo}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {area && <Chip>{area.nome}</Chip>}
                    {p.fase && <Chip>{p.fase}</Chip>}
                    {p.estagio && <Chip>{p.estagio}</Chip>}
                    {p.prazo && (
                      <Chip className={diasEntre(hoje, p.prazo) < 14 ? '!bg-ambar-50 !text-ambar-700' : ''}>Prazo {formatarData(p.prazo)}</Chip>
                    )}
                    {p.lembrete_em && <Chip>Lembrar em {formatarData(p.lembrete_em)}</Chip>}
                    {p.situacao === 'ativo' && (n === 0
                      ? <Chip className="!bg-ambar-50 !text-ambar-700">Sem próxima ação</Chip>
                      : <Chip>{n} {n === 1 ? 'ação aberta' : 'ações abertas'}</Chip>)}
                  </div>
                </Link>
                {p.situacao === 'futuro' && (
                  <div className="border-t border-linha px-4 py-2">
                    <Botao variante="fantasma" onClick={() => ativar(p.id)}>Ativar projeto</Botao>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <ModalProjeto
        aberto={novo}
        aoFechar={() => setNovo(false)}
        situacaoInicial={aba}
        aoSalvar={(id, situacao) => { if (situacao === 'ativo') setFluxo({ tipo: 'ativacao', projetoId: id }) }}
      />
    </>
  )
}
