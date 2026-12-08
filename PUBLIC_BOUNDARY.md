# What this public repository may hold

This repository is public. It holds two things:

1. **Installers**, attached to [Releases](https://github.com/janussanders/bamm-installers/releases).
2. **BAMM Learn pages** in `site/learn/`, served by GitHub Pages.

Every pull request runs `scripts/check-public-boundary.mjs` (workflow **public-boundary**), which must pass before merge.

## Allowed in `site/`

Finished HTML pages with their inline CSS and JS, images, video, captions, fonts, finished PDF documents (such as a white paper), and each page's `artifact.json`.

## Never allowed

- Source code: TypeScript, Motoko, Candid, unbundled JavaScript, source maps
- Keys, tokens, `.env` files, canister ids, internal addresses or API paths
- `package.json`, lockfiles, `node_modules`
- Real customer data. Every number on a Learn page is an example
- Pages that load scripts from other sites, contact any server, or track visitors

## Rules for Learn pages

- Each page folder has `index.html` with `<meta name="bamm-artifact" content="<id>@<version>">` and a Content-Security-Policy with `connect-src 'none'`.
- Each `artifact.json` is approved (`status` approved or published, `approvedBy` set) and lists the claims the page makes.
- `learn/<slug>/v<n>/` is never changed after it is published. Updates are a new version.
- There is no way to skip the check. A wrong finding is fixed by a reviewed change to the page or to the rule.
