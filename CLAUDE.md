# GTD (Carmen e Carol)

App React + Vite + TypeScript + Tailwind 4, PWA, com Supabase (Auth, Postgres com RLS) e deploy no Netlify.

- A lógica de agenda fica em `src/lib/agenda.ts` e `src/lib/datas.ts` (funções puras, testadas com `npm test`). Não duplique cálculo de horário nos componentes.
- Os horários dos blocos são "horário de parede" de São Paulo; o banco guarda `timestamptz` para compromissos.
- Contadores de ações concluídas são do banco (gatilho `contar_conclusao`). Não mantenha contagem no front.
- Todo dado do usuário depende de RLS. Não use a chave `service_role` no front. A agenda da outra usuária só vem pela função `agenda_outra`.
- Schema documentado em `supabase/migrations/`. Mudanças de schema vão em nova migration.
- Interface em português do Brasil, sem texto em caixa alta, com alvos de toque de pelo menos 44 px.
