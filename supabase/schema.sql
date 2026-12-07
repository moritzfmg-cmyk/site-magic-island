-- Estrutura do banco do site (projeto Supabase magic-island). Já aplicada.
create table public.imoveis (
  codigo text primary key,
  situacao text not null check (situacao in ('pronto','lancamento')),
  tipo text not null, titulo text not null, bairro text not null, cidade text not null, regiao text not null,
  preco numeric(14,2) not null check (preco >= 0),
  area_min numeric(10,2) not null, area_max numeric(10,2),
  quartos_min int not null default 0, quartos_max int, vagas int not null default 0,
  destaques text[] not null default '{}', entrega text, foto_url text, descricao text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now()
);
create table public.contatos (
  id bigint generated always as identity primary key,
  nome text not null check (char_length(nome) between 1 and 120),
  whatsapp text not null check (char_length(whatsapp) between 6 and 30),
  assunto text check (char_length(assunto) <= 60),
  mensagem text check (char_length(mensagem) <= 2000),
  imovel_codigo text references public.imoveis(codigo) on delete set null,
  criado_em timestamptz not null default now()
);
alter table public.imoveis enable row level security;
alter table public.contatos enable row level security;
create policy "imoveis leitura publica dos ativos" on public.imoveis for select to anon, authenticated using (ativo = true);
create policy "contatos envio publico" on public.contatos for insert to anon, authenticated with check (true);
grant select on public.imoveis to anon, authenticated;
grant insert on public.contatos to anon, authenticated;
