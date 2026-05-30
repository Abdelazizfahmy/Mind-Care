CREATE SCHEMA IF NOT EXISTS _realtime;
CREATE SCHEMA IF NOT EXISTS supabase_realtime;

CREATE TABLE IF NOT EXISTS supabase_realtime.tenants (
    tenant_id text primary key,
    private_key text,
    jwt_secret text
);

insert into supabase_realtime.tenants (tenant_id, private_key, jwt_secret)
values ('realtime-dev', 'supabaserealtime', '68a080ee50b64d3b1b0d052523a7aacd')
on conflict (tenant_id) do update set jwt_secret = EXCLUDED.jwt_secret;
