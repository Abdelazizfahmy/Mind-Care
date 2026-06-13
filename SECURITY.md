# Mind Care Security Documentation

## Security Model

Security depends on Supabase authentication, route-level checks, storage permissions, database policies, and environment configuration. Generated docs intentionally list environment variable keys only and never values.

## Production Risks

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Committed or shared secrets | Credential exposure | Rotate secrets and keep values out of docs and git |
| Anonymous local mode used in production | Shared data and weak accountability | Enable Supabase auth for multi-user deployments |
| No TLS/reverse proxy | Plaintext traffic | Add Caddy, Nginx, Traefik, or managed HTTPS |
| Unverified AI safety | Unsafe guidance risk | Add crisis detection, disclaimers, escalation, and clinical review |
| Open internal ports | Database/admin exposure | Restrict network binding and firewall rules |
