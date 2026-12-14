# Security Policy

Navtally is a local-first, single-user trading journal. It has no accounts, no
cloud service, and no exchange integration. The security boundary is your own
machine. The shipped `npm run dev` and `npm start` scripts bind the server to
loopback only, and every API route rejects requests whose `Host` is not
`localhost`, `127.0.0.1` or `::1`. Mutating requests (POST, PUT and DELETE)
receive additional checks: a browser `Origin`, when present, must match the
request scheme, host and port; `Sec-Fetch-Site`, when present, must be
`same-origin` or `none`; and a request body must use `application/json`.

The loopback binding comes from the shipped `npm run dev` and `npm start`
scripts. If you serve the application another way — for example a manual
deployment or behind a reverse proxy — keep it bound to loopback yourself.

## Supported versions

Security fixes are provided for the current `main` branch, and for v1.0.0 once
it is officially released, on a best-effort basis. There is no published release
or tag yet. There are no long-term support commitments at this stage, and no
response-time SLA.

| Version | Supported |
| --- | --- |
| `main` (development) | Yes |
| v1.0.0 (when officially released) | Yes |
| Older versions | No |

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub:

**Security → Report a vulnerability** on
<https://github.com/navtally/Navtally/security/advisories/new>

Do not open a public issue, pull request, or discussion that contains
vulnerability details, proof-of-concept exploits, or information about another
person's data. Private reporting keeps the report confidential until a fix is
available.

If the private reporting form is not yet available on the repository, open a
minimal public issue that asks for a private contact channel and contains no
vulnerability details.

## Scope

In scope:

- The application code in this repository.
- The local API request guard (host, origin, fetch-metadata, content-type and
  body-size checks).
- Trade storage, CSV/JSON import, and the import size limits.

Out of scope:

- A machine that is already compromised.
- The security of your operating system account, filesystem permissions,
  backups, or device.
- Third-party dependencies — please report those upstream.

## Data at rest and backups

Navtally does not encrypt the SQLite database or the CSV and JSON files you
export. The database is created at `data/navtally.db` by default; set the
`NAVTALLY_DB_PATH` environment variable to use a different location. Protect your
device and your backups with normal operating-system controls, and treat
exported backups as sensitive financial records.

Never attach a real database file, backup, or trading history to an issue,
discussion, or pull request. Use synthetic data instead.
