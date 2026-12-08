# Contributing

## Setup

Use Node.js 26.14.0, from `.nvmrc`. Install dependencies with `npm ci`, copy `.env.example` to `.env`, and start the stack with `npm run dev`.

## Checks

Run these before opening a pull request:

```bash
npm run lint
npm run typecheck
npm run test:coverage
```

`npm run format` applies Biome fixes. UI changes that need a browser also need `npm run test:ui`, with Postgres available at `DATABASE_URL`.

## Code

Biome is the formatter and the linter. TypeScript is strict. Do not add `any`, unused imports, or `console` calls.

Keep request-time work inside the request. Database access goes through `prepareDatabase()`. Authentication decisions that need the database stay out of `proxy.ts`.

Read the TSDoc on the function you are changing before editing billboard status, visits, image deletion, sessions, or passwords. Those comments record the rules that are easy to break while the page still looks fine. The important files are `db/billboards.ts`, `db/images.ts`, `db/websites.ts`, `db/users.ts`, `lib/password.ts`, `lib/session.ts`, `lib/storage.ts`, and `proxy.ts`.

## Releases

Push a tag named `v1.2.3` to publish the container image. The release workflow runs the same checks as CI, then pushes `ghcr.io/<owner>/billboard-manager` for `linux/amd64` and `linux/arm64`. A tag that contains a hyphen, such as `v1.2.3-rc.1`, is a pre-release and does not move `latest`.

## Pull requests

Describe the behavior change and how you tested it. Screenshots help for visual changes. A maintainer listed in [MAINTAINERS.md](MAINTAINERS.md) reviews the change.
