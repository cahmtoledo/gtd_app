# Banco de dados (Supabase)

O schema já está aplicado no projeto `vmurjnfgpwhqownxhmtf`. O arquivo em `migrations/` documenta o que existe.

- **RLS** em todas as tabelas: cada usuária só lê e escreve os próprios dados.
- **Calendário compartilhado**: a única exceção é a função `agenda_outra(p_de, p_ate)`, que devolve a agenda da outra usuária em modo leitura.
- **Cadastro restrito**: a tabela `emails_permitidos` (fora do repositório) define quem pode criar conta.
- **Contagem permanente**: o gatilho `contar_conclusao` mantém `contador_acoes` ao concluir ou reabrir ações.
- **Expurgo**: `pg_cron` roda `purgar_acoes_concluidas()` todo dia às 03:00 (Brasília) e apaga ações concluídas há mais de 15 dias.
- `acoes.google_event_id` e `compromissos.google_event_id` estão reservados para a fase 2 (Google Agenda).
