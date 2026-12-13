import { useState } from 'react'
import { supabase, mensagemErro } from '../lib/supabase'
import { useDados } from '../hooks/useDados'
import { Botao, Cartao, Erro, Icone, Titulo } from '../components/ui'

function ListaEditavel({ itens, rotuloNovo, comCor, aoSalvar, aoExcluir }: {
  itens: { id: string; nome: string; cor?: string }[]
  rotuloNovo: string
  comCor?: boolean
  aoSalvar: (nome: string, cor: string, id?: string) => Promise<void>
  aoExcluir: (id: string) => Promise<void>
}) {
  const [novo, setNovo] = useState('')
  const [cor, setCor] = useState('#2a7a9b')
  const [erro, setErro] = useState<string | null>(null)

  const tentar = async (fn: () => Promise<void>) => {
    try { setErro(null); await fn() } catch (e) { setErro(mensagemErro(e)) }
  }

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {itens.map((i) => (
          <ItemEditavel key={i.id} item={i} comCor={comCor} aoSalvar={(n, c) => tentar(() => aoSalvar(n, c, i.id))}
            aoExcluir={() => { if (window.confirm(`Excluir “${i.nome}”? Ele sai das ações, projetos e blocos que o usam.`)) void tentar(() => aoExcluir(i.id)) }} />
        ))}
      </ul>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!novo.trim()) return; void tentar(async () => { await aoSalvar(novo, cor); setNovo('') }) }}>
        {comCor && <input type="color" aria-label="Cor" value={cor} onChange={(e) => setCor(e.target.value)} className="h-11 w-12 shrink-0 rounded-xl border border-linha bg-white p-1" />}
        <input className="campo" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder={rotuloNovo} aria-label={rotuloNovo} />
        <Botao type="submit" variante="secundario" disabled={!novo.trim()}><Icone nome="mais" className="h-4 w-4" />Criar</Botao>
      </form>
      {erro && <Erro texto={erro} />}
    </div>
  )
}

function ItemEditavel({ item, comCor, aoSalvar, aoExcluir }: {
  item: { id: string; nome: string; cor?: string }; comCor?: boolean; aoSalvar: (nome: string, cor: string) => void; aoExcluir: () => void
}) {
  const [nome, setNome] = useState(item.nome)
  const [cor, setCor] = useState(item.cor ?? '#64748b')
  const mudou = nome.trim() !== item.nome || cor !== (item.cor ?? '#64748b')
  return (
    <li className="flex items-center gap-2">
      {comCor && <input type="color" aria-label={`Cor de ${item.nome}`} value={cor} onChange={(e) => setCor(e.target.value)} className="h-11 w-12 shrink-0 rounded-xl border border-linha bg-white p-1" />}
      <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} aria-label={`Nome de ${item.nome}`} />
      {mudou && nome.trim() && <Botao onClick={() => aoSalvar(nome, cor)}>Salvar</Botao>}
      <button type="button" onClick={aoExcluir} aria-label={`Excluir ${item.nome}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-perigo-600 hover:bg-perigo-50">
        <Icone nome="lixeira" />
      </button>
    </li>
  )
}

export default function Configuracoes() {
  const { perfil, areas, contextos, api } = useDados()
  const [nome, setNome] = useState(perfil?.nome ?? '')
  const [salvo, setSalvo] = useState(false)

  return (
    <>
      <Titulo>Ajustes</Titulo>
      <div className="space-y-5">
        <Cartao>
          <h2 className="mb-3 font-bold">Seu perfil</h2>
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); await api.salvarNome(nome); setSalvo(true) }}>
            <input className="campo" value={nome} onChange={(e) => { setNome(e.target.value); setSalvo(false) }} aria-label="Nome" />
            <Botao type="submit" variante="secundario" disabled={!nome.trim() || nome.trim() === perfil?.nome}>{salvo ? 'Salvo' : 'Salvar'}</Botao>
          </form>
          <p className="mt-2 text-sm text-suave">{perfil?.email}</p>
        </Cartao>

        <Cartao>
          <h2 className="mb-1 font-bold">Contextos</h2>
          <p className="mb-3 text-sm text-suave">Onde, com o quê ou em que momento você faz cada coisa.</p>
          <ListaEditavel itens={contextos} comCor rotuloNovo="Novo contexto, ex.: @mercado" aoSalvar={(n, c, id) => api.salvarContexto(n, c, id)} aoExcluir={api.excluirContexto} />
        </Cartao>

        <Cartao>
          <h2 className="mb-1 font-bold">Áreas da vida</h2>
          <p className="mb-3 text-sm text-suave">Agrupam ações e projetos.</p>
          <ListaEditavel itens={areas} rotuloNovo="Nova área, ex.: Saúde" aoSalvar={(n, _c, id) => api.salvarArea(n, id)} aoExcluir={api.excluirArea} />
        </Cartao>

        <Cartao className="!border-dashed bg-white/60">
          <h2 className="font-bold">Em breve</h2>
          <p className="mt-1 text-sm text-suave">Sincronização com o Google Agenda e notificações no celular.</p>
        </Cartao>

        <Botao variante="secundario" onClick={() => supabase.auth.signOut()}><Icone nome="sair" className="h-4 w-4" />Sair da conta</Botao>
      </div>
    </>
  )
}
