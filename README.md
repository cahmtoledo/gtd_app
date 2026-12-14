# GTD — Carmen e Carol

App web (PWA) de produtividade pessoal inspirado em GTD e time-blocking por contextos, para duas usuárias com dados totalmente separados e uma única parte compartilhada: o calendário, em modo leitura.

**Stack:** Vite, React, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, RLS, pg_cron), Netlify.

## Rodar localmente

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # testes da lógica de agenda e fuso horário
npm run build    # gera dist/
```

As chaves do Supabase têm valor padrão no código. A chave `publishable` é pública por design, e a proteção está nas políticas RLS. Para usar outro projeto, defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Estrutura

```
src/lib/agenda.ts      recorte de blocos de contexto (função pura, com testes)
src/lib/datas.ts       datas e horas no fuso America/Sao_Paulo
src/hooks/             autenticação, dados do usuário, agenda, contexto atual
src/components/        interface base, formulários, linha do tempo, fluxos
src/pages/             Captura, Ações, Projetos, Agenda, Histórico, Relatório, Ajustes
supabase/migrations/   schema documentado
```

## Decisões

- O recorte dos blocos é calculado na hora de exibir: compromissos e ações agendadas têm precedência. Nada fragmentado é gravado.
- O contador de ações concluídas é mantido por gatilho no banco, e o expurgo de 15 dias não apaga a contagem.
- O fuso é sempre São Paulo, mesmo que o aparelho esteja em outro.
- **Prazo** de uma ação é a data limite; **agendar** é marcar quando fazer (com horário, ou para o dia todo sem horário). São campos separados.
- Prazos (de ações e projetos) ficam vermelhos a partir de 14 dias antes, com saturação crescente; vermelho escuro quando vencidos (`src/lib/prazo.ts`, com teste de contraste).
- A área de uma ação é a do projeto, quando existe; senão a própria.
- Ações delegadas têm "cobrar em": o app avisa ao abrir quando a data chega.
- Captura aceita texto longo em Markdown; ao virar ação, projeto ou compromisso, a primeira linha vira título e o resto vira notas.
- Fase 2: Google Agenda (OAuth, sincronização nos dois sentidos) e notificações push.

## Primeiro acesso

Só os e-mails autorizados no banco conseguem criar conta. Na tela de login, use **Criar conta**, confirme o e-mail e entre. No Supabase, configure *Authentication → URL Configuration* com o endereço do site.
