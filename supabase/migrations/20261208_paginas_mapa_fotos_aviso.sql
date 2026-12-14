-- mapa e galeria
alter table public.imoveis add column if not exists lat numeric(9,6), add column if not exists lng numeric(9,6), add column if not exists fotos text[] not null default '{}';
comment on column public.imoveis.lat is 'Latitude (opcional). Sem ela o site usa o centro aproximado do bairro.';
comment on column public.imoveis.fotos is 'Links (https) das fotos do imóvel, na ordem da galeria. foto_url continua sendo a capa.';
-- aviso de contato novo (chama a Edge Function avisar-contato)
alter table public.contatos add column if not exists avisado_em timestamptz, add column if not exists aviso text;
create extension if not exists pg_net with schema extensions;
create or replace function public.avisar_contato_novo() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://vvrshrqqkofdwsflpcac.supabase.co/functions/v1/avisar-contato',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type":"application/json"}'::jsonb,
    timeout_milliseconds := 8000);
  return new;
exception when others then
  return new; -- o contato é salvo mesmo se o aviso falhar
end $$;
revoke execute on function public.avisar_contato_novo() from public, anon, authenticated;
drop trigger if exists contatos_avisar on public.contatos;
create trigger contatos_avisar after insert on public.contatos for each row execute function public.avisar_contato_novo();
