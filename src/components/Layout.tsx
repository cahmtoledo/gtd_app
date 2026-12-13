import { NavLink, Outlet } from 'react-router-dom'
import { useDados } from '../hooks/useDados'
import { ContextoAtualProvider, useContextoAtual } from '../hooks/useContextoAtual'
import { Carregando, Erro, Icone } from './ui'
import { AlertasFuturos, FluxoProjeto } from './Fluxos'
import { horaDe } from '../lib/datas'

const ITENS = [
  { para: '/', rotulo: 'Captura', icone: 'captura' },
  { para: '/acoes', rotulo: 'Ações', icone: 'acoes' },
  { para: '/projetos', rotulo: 'Projetos', icone: 'projetos' },
  { para: '/calendario', rotulo: 'Agenda', icone: 'calendario' },
  { para: '/historico', rotulo: 'Histórico', icone: 'historico' },
  { para: '/config', rotulo: 'Ajustes', icone: 'config' },
] as const

function BannerContexto() {
  const { atual, proximo } = useContextoAtual()
  const cor = atual?.contexto?.cor ?? '#9aa8b2'
  return (
    <div className="nao-imprimir sticky top-0 z-20 border-b border-linha bg-white/95 pt-seguro backdrop-blur" role="status" aria-live="polite">
      <div className="mx-auto flex max-w-3xl items-stretch gap-3 px-4 py-2.5">
        <span className="w-1.5 shrink-0 rounded-full" style={{ background: cor }} aria-hidden="true" />
        <div className="min-w-0">
          {atual ? (
            <>
              <p className="text-xs font-medium text-suave">Contexto atual</p>
              <p className="truncate text-lg font-bold leading-tight">
                {atual.contexto?.nome ?? 'Contexto removido'}
                <span className="ml-2 text-sm font-semibold text-suave">
                  ({horaDe(atual.segmento.inicio)} - {horaDe(atual.segmento.fim)})
                </span>
              </p>
            </>
          ) : (
            <>
              <p className="text-lg font-bold leading-tight">Sem contexto agora</p>
              <p className="text-xs text-suave">
                {proximo ? `Próximo: ${proximo.contexto?.nome ?? 'contexto'} às ${horaDe(proximo.segmento.inicio)}` : 'Nada mais planejado para hoje'}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default function Layout() {
  const { carregando, erro, recarregar } = useDados()
  return (
    <ContextoAtualProvider>
      <div className="min-h-dvh md:pl-56">
        <nav aria-label="Principal" className="nao-imprimir fixed inset-x-0 bottom-0 z-30 border-t border-linha bg-white pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:left-0 md:right-auto md:w-56 md:border-r md:border-t-0 md:pb-0">
          <p className="hidden px-5 pb-2 pt-6 text-xl font-extrabold tracking-tight text-petroleo-700 md:block">GTD</p>
          <ul className="grid grid-cols-6 md:block md:px-3">
            {ITENS.map((i) => (
              <li key={i.para}>
                <NavLink
                  to={i.para}
                  end={i.para === '/'}
                  className={({ isActive }) =>
                    `flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold md:min-h-11 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-sm ${isActive ? 'text-petroleo-700 md:bg-petroleo-50' : 'text-suave hover:text-tinta'}`
                  }
                >
                  <Icone nome={i.icone} />
                  {i.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <BannerContexto />
        <main className="pb-seguro mx-auto max-w-3xl px-4 pt-5">
          {carregando ? <Carregando /> : erro ? <Erro texto={erro} aoTentar={recarregar} /> : <Outlet />}
        </main>
        <FluxoProjeto />
        <AlertasFuturos />
      </div>
    </ContextoAtualProvider>
  )
}
