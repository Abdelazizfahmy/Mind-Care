-- create a function to handle new user signups
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.users (id, email, role, created_at, updated_at)
  values (new.id, new.email, 'user', now(), now());
  return new;
end;
$$;

-- drop trigger if exists to avoid errors
drop trigger if exists on_auth_user_created on auth.users;

-- trigger the function every time a user is created
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
