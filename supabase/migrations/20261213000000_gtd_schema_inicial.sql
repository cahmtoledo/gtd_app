-- Schema do GTD (já aplicado no projeto Supabase). Os e-mails autorizados NÃO ficam no repositório:
-- inserir em public.emails_permitidos pelo SQL Editor do Supabase.
create extension if not exists pg_cron;

create table public.emails_permitidos (email text primary key);
alter table public.emails_permitidos enable row level security; -- sem policies: só o servidor lê

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null, email text not null, created_at timestamptz not null default now()
);
create table public.areas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null, unique (user_id, nome)
);
create table public.contextos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nome text not null, cor text not null default '#64748b', unique (user_id, nome)
);
create table public.capturas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  texto text not null, created_at timestamptz not null default now()
);
create table public.projetos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null,
  area_id uuid references public.areas(id) on delete set null,
  prazo date,
  situacao text not null default 'ativo' check (situacao in ('ativo','futuro','concluido')),
  fase text check (fase in ('Organização','Desenvolvimento','Revisão','Divulgação')),
  estagio text check (estagio in ('Devaneio','Desejável','Projeto Futuro')),
  lembrete_em date,
  iniciado_em timestamptz not null default now(),
  concluido_em timestamptz,
  created_at timestamptz not null default now()
);
create table public.acoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null default 'À definir',
  projeto_id uuid references public.projetos(id) on delete cascade,
  area_id uuid references public.areas(id) on delete set null,
  status text not null default 'livre' check (status in ('livre','agendada','delegada','bloqueada')),
  delegada_para text, inicio timestamptz, fim timestamptz, concluida_em timestamptz,
  google_event_id text, -- reservado para a fase 2 (Google Agenda)
  created_at timestamptz not null default now(),
  check (status <> 'agendada' or inicio is not null)
);
create table public.acao_contextos (
  acao_id uuid not null references public.acoes(id) on delete cascade,
  contexto_id uuid not null references public.contextos(id) on delete cascade,
  primary key (acao_id, contexto_id)
);
create table public.compromissos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  titulo text not null, inicio timestamptz not null, fim timestamptz not null, notas text,
  google_event_id text, created_at timestamptz not null default now(),
  check (fim > inicio)
);
create table public.template_semanal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  dia_semana smallint not null check (dia_semana between 0 and 6), -- 0 = domingo
  hora_inicio time not null, hora_fim time not null,
  contexto_id uuid not null references public.contextos(id) on delete cascade,
  check (hora_fim > hora_inicio)
);
create table public.dias_personalizados (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data date not null, primary key (user_id, data)
);
create table public.blocos_dia (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  data date not null, hora_inicio time not null, hora_fim time not null,
  contexto_id uuid not null references public.contextos(id) on delete cascade,
  check (hora_fim > hora_inicio)
);
create table public.contador_acoes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  projeto_id uuid references public.projetos(id) on delete cascade,
  ano int not null, total int not null default 0
);
create unique index contador_acoes_unico on public.contador_acoes
  (user_id, ano, (coalesce(projeto_id, '00000000-0000-0000-0000-000000000000'::uuid)));

create index on public.areas (user_id);
create index on public.contextos (user_id);
create index on public.capturas (user_id, created_at);
create index on public.projetos (user_id, situacao);
create index on public.projetos (area_id);
create index on public.acoes (user_id, concluida_em);
create index on public.acoes (projeto_id);
create index on public.acoes (area_id);
create index on public.acao_contextos (contexto_id);
create index on public.compromissos (user_id, inicio);
create index on public.template_semanal (user_id, dia_semana);
create index on public.template_semanal (contexto_id);
create index on public.blocos_dia (user_id, data);
create index on public.blocos_dia (contexto_id);
create index on public.contador_acoes (user_id, ano);
create index on public.contador_acoes (projeto_id);

-- RLS: cada usuária só enxerga e altera os próprios dados
do $$
declare t text;
begin
  foreach t in array array['areas','contextos','capturas','projetos','acoes','compromissos','template_semanal','dias_personalizados','blocos_dia'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "dono_total" on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
create policy "ver_perfis" on public.profiles for select to authenticated using (true);
create policy "editar_proprio_perfil" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

alter table public.contador_acoes enable row level security;
create policy "ver_proprio_contador" on public.contador_acoes for select to authenticated using ((select auth.uid()) = user_id);

alter table public.acao_contextos enable row level security;
create policy "dono_total" on public.acao_contextos for all to authenticated
  using (exists (select 1 from public.acoes a where a.id = acao_id and a.user_id = (select auth.uid())))
  with check (
    exists (select 1 from public.acoes a where a.id = acao_id and a.user_id = (select auth.uid()))
    and exists (select 1 from public.contextos c where c.id = contexto_id and c.user_id = (select auth.uid()))
  );

-- Só e-mails da lista criam conta
create or replace function public.restringir_cadastro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.emails_permitidos where lower(email) = lower(new.email)) then
    raise exception 'Cadastro não permitido para este e-mail';
  end if;
  return new;
end $$;
create trigger restringir_cadastro before insert on auth.users for each row execute function public.restringir_cadastro();

-- Novo usuário: perfil + áreas e contextos padrão
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, nome, email)
  values (new.id, initcap(split_part(split_part(new.email, '@', 1), '.', 1)), new.email);
  insert into public.areas (user_id, nome)
    select new.id, n from unnest(array['Família','Trabalho','Finanças','Faculdade','Saúde','Casa']) n;
  insert into public.contextos (user_id, nome, cor)
    select new.id, n, c from (values
      ('@trabalho','#2563eb'),('@faculdade','#7c3aed'),('@golden_hour','#f59e0b'),
      ('@fds','#10b981'),('@almoço','#ef4444'),('@deslocamento','#64748b'),
      ('@descanso','#06b6d4'),('@mozi','#ec4899')) as v(n, c);
  return new;
end $$;
create trigger novo_usuario after insert on auth.users for each row execute function public.novo_usuario();

-- Contagem permanente ao concluir (ou reabrir) uma ação
create or replace function public.contar_conclusao() returns trigger
language plpgsql security definer set search_path = public as $$
declare delta int; ano_ref int;
begin
  if old.concluida_em is null and new.concluida_em is not null then
    delta := 1; ano_ref := extract(year from (new.concluida_em at time zone 'America/Sao_Paulo'));
  elsif old.concluida_em is not null and new.concluida_em is null then
    delta := -1; ano_ref := extract(year from (old.concluida_em at time zone 'America/Sao_Paulo'));
  else
    return new;
  end if;
  insert into public.contador_acoes (user_id, projeto_id, ano, total)
  values (new.user_id, new.projeto_id, ano_ref, greatest(delta, 0))
  on conflict (user_id, ano, (coalesce(projeto_id, '00000000-0000-0000-0000-000000000000'::uuid)))
  do update set total = greatest(public.contador_acoes.total + delta, 0);
  return new;
end $$;
create trigger contar_conclusao after update of concluida_em on public.acoes for each row execute function public.contar_conclusao();

-- Expurgo de ações concluídas há mais de 15 dias (os contadores já foram gravados)
create or replace function public.purgar_acoes_concluidas() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  delete from public.acoes where concluida_em < now() - interval '15 days';
  get diagnostics n = row_count;
  return n;
end $$;

-- Calendário da outra usuária (somente leitura)
create or replace function public.agenda_outra(p_de date, p_ate date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  outra uuid;
  de_ts timestamptz := (p_de::timestamp at time zone 'America/Sao_Paulo');
  ate_ts timestamptz := ((p_ate + 1)::timestamp at time zone 'America/Sao_Paulo');
begin
  select id into outra from public.profiles where id <> auth.uid() limit 1;
  if outra is null then return null; end if;
  return jsonb_build_object(
    'nome', (select nome from public.profiles where id = outra),
    'contextos', coalesce((select jsonb_agg(to_jsonb(c) - 'user_id') from public.contextos c where c.user_id = outra), '[]'::jsonb),
    'template', coalesce((select jsonb_agg(to_jsonb(t) - 'user_id') from public.template_semanal t where t.user_id = outra), '[]'::jsonb),
    'dias_personalizados', coalesce((select jsonb_agg(d.data) from public.dias_personalizados d where d.user_id = outra and d.data between p_de and p_ate), '[]'::jsonb),
    'blocos_dia', coalesce((select jsonb_agg(to_jsonb(b) - 'user_id') from public.blocos_dia b where b.user_id = outra and b.data between p_de and p_ate), '[]'::jsonb),
    'compromissos', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'titulo', x.titulo, 'inicio', x.inicio, 'fim', x.fim))
        from public.compromissos x where x.user_id = outra and x.inicio < ate_ts and x.fim > de_ts), '[]'::jsonb),
    'agendadas', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'titulo', a.titulo, 'inicio', a.inicio, 'fim', a.fim))
        from public.acoes a where a.user_id = outra and a.status = 'agendada' and a.concluida_em is null
        and a.inicio < ate_ts and coalesce(a.fim, a.inicio + interval '1 hour') > de_ts), '[]'::jsonb)
  );
end $$;

revoke execute on function public.restringir_cadastro() from public, anon, authenticated;
revoke execute on function public.novo_usuario() from public, anon, authenticated;
revoke execute on function public.contar_conclusao() from public, anon, authenticated;
revoke execute on function public.purgar_acoes_concluidas() from public, anon, authenticated;
revoke execute on function public.agenda_outra(date, date) from public, anon;
grant execute on function public.agenda_outra(date, date) to authenticated;

-- Expurgo diário às 03:00 (horário de Brasília)
select cron.schedule('purga-acoes-15d', '0 6 * * *', $$select public.purgar_acoes_concluidas()$$);
