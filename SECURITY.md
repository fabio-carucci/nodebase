# Security policy

Nodebase is a Lab project, but it runs in production at [nodebase.fabio-carucci.com](https://nodebase.fabio-carucci.com) and stores people's credentials, so security reports are welcome and taken seriously.

## Reporting a vulnerability

Report it privately through [GitHub's private vulnerability reporting](https://github.com/fabio-carucci/nodebase/security/advisories/new). Please do not open a public issue.

A useful report says what is affected, how to reproduce it and what an attacker could do with it. Reports are read and answered as soon as possible.

## Testing

- Use your own accounts or guest sessions, and only your own data.
- Do not try to access other people's workflows, credentials or runs, and do not degrade the service for others.
- Webhooks, the HTTP node and sign-in are rate limited; please stay within reasonable volumes.

## Supported versions

Only the current `main` branch, which is what production runs.
