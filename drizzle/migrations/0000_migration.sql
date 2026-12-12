create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create policy "own roles" on public.user_roles for select to authenticated using (user_id = auth.uid());

create or replace function public.handle_new_user_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where role='admin') then
    insert into public.user_roles(user_id, role) values (new.id, 'admin');
  end if;
  insert into public.user_roles(user_id, role) values (new.id, 'user') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created_role after insert on auth.users for each row execute function public.handle_new_user_role();

create table public.categories (id uuid primary key default gen_random_uuid(), name text not null, image_url text, position int not null default 0, created_at timestamptz not null default now());
grant select on public.categories to anon, authenticated; grant insert, update, delete on public.categories to authenticated; grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "public read cat" on public.categories for select using (true);
create policy "admin write cat" on public.categories for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.products (id uuid primary key default gen_random_uuid(), category_id uuid references public.categories(id) on delete set null, name text not null, description text not null default '', price numeric(10,2) not null default 0, old_price numeric(10,2), image_url text, available boolean not null default true, position int not null default 0, created_at timestamptz not null default now());
grant select on public.products to anon, authenticated; grant insert, update, delete on public.products to authenticated; grant all on public.products to service_role;
alter table public.products enable row level security;
create policy "public read prod" on public.products for select using (true);
create policy "admin write prod" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.orders (id uuid primary key default gen_random_uuid(), user_id uuid not null, customer_name text not null, phone text not null, delivery_type text not null default 'entrega', address text, notes text, payment_method text not null default 'pix', items jsonb not null, total numeric(10,2) not null, status text not null default 'recebido', created_at timestamptz not null default now());
grant select, insert, update on public.orders to authenticated; grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "own orders read" on public.orders for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "own orders insert" on public.orders for insert to authenticated with check (user_id = auth.uid());
create policy "admin orders update" on public.orders for update to authenticated using (public.has_role(auth.uid(),'admin'));

insert into storage.objects (bucket_id, name) select 'x','x' where false;

with c as (insert into public.categories(name, image_url, position) values
 ('Buquê de Flores','/images/cat-buque.jpg',1),('Orquídeas','/images/cat-orquidea.jpg',2),('Cestas','/images/cat-cesta.jpg',3),('Cartões prontos','/images/cat-cartao.jpg',4),('Coroa de Flores','/images/cat-coroa.jpg',5),('Terra','/images/cat-terra.jpg',6) returning id, name)
insert into public.products(category_id, name, description, price, old_price, image_url, position)
select c.id, p.name, p.descr, p.price, p.old, p.img, p.pos from c join (values
 ('Buquê de Flores','Buquê de 6 rosas','Buquê composto por 6 rosas e uma seleção de folhagens diversas.',105.00,120.00,'/images/cat-buque.jpg',1),
 ('Buquê de Flores','Buquê de 12 rosas','Doze rosas vermelhas com folhagens e papel especial.',189.90,null,'/images/cat-buque.jpg',2),
 ('Orquídeas','Orquídea Phalaenopsis','Orquídea em vaso de cerâmica, ideal para presentear.',149.90,null,'/images/cat-orquidea.jpg',1),
 ('Cestas','Cesta café da manhã','Cesta com flores, pães, frutas e mimos.',219.90,null,'/images/cat-cesta.jpg',1),
 ('Cartões prontos','Cartão Te amo','Cartão impresso para acompanhar seu presente.',9.90,null,'/images/cat-cartao.jpg',1),
 ('Coroa de Flores','Coroa de flores tradicional','Coroa com flores naturais e faixa personalizada.',390.00,null,'/images/cat-coroa.jpg',1),
 ('Terra','Terra adubada 2kg','Substrato adubado para vasos e jardins.',19.90,null,'/images/cat-terra.jpg',1)
) as p(cat,name,descr,price,old,img,pos) on p.cat = c.name;