![Billboard Manager](banner.jpg)

[![CI](https://github.com/chrisenytc/billboard-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/chrisenytc/billboard-manager/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![Node.js](https://img.shields.io/badge/node-26.14.0-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/) [![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Next.js](https://img.shields.io/badge/Next.js-16.5.1-000000?logo=nextdotjs)](https://nextjs.org/) [![Docker](https://img.shields.io/badge/ghcr.io-billboard--manager-2496ED?logo=docker&logoColor=white)](https://github.com/chrisenytc/billboard-manager/pkgs/container/billboard-manager)

# Billboard Manager

> Self-hosted Next.js app for outdoor boards: the artwork on them, the sites they advertise, and the visits they record.

> You keep a catalog of billboards, upload artwork, attach a destination site, and count visits from the QR code on each board. The app stores data in Postgres and files in any S3-compatible store. One Postgres driver is used for every provider, including a database you run yourself.

## Screenshot

![Billboard Manager Screenshot](screenshot.png)

## Quick start

You need Node.js 26.14.0 and Docker with Compose.

```bash
git clone git@github.com:chrisenytc/billboard-manager.git
cd billboard-manager
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in:

- username `admin`
- password `admin`

Change that password after the first sign-in. The account is created only when the users table is empty. The first database connection also applies the SQL migrations in `drizzle/`.

`npm run dev` builds the app image and starts three services:

| Service   | Address                                                              |
| --------- | -------------------------------------------------------------------- |
| App       | [http://localhost:3000](http://localhost:3000)                       |
| Postgres  | `localhost:5432`                                                     |
| SeaweedFS | `localhost:8333` (S3). Ports 8080, 8888, and 9333 are published too. |

## Register a visit

A visit is one request to the public registration route. No sign-in is required. Set the billboard to **Active** first. A new billboard starts as **Created**, and a Created, Paused, or Completed board does not record a visit.

Copy the billboard id from its card, then request:

```bash
curl -sS "http://localhost:3000/billboard/BILLBOARD_ID/register"
```

The response is JSON:

```json
{ "registered": true }
```

`registered` is `true` only when that billboard exists and is Active. Any other id or status returns `{ "registered": false }` and stores nothing. Each `true` response adds one visit. The count shows on the billboard and on the dashboard.

The QR code on the billboard image does not call this route. It opens the destination website with the id in the query string, for example `https://example.com?billboard_id=BILLBOARD_ID`. A localhost domain uses `http` instead of `https`. That site reads `billboard_id` and calls the registration route above.

## Billboard as a service

Use [Blip](https://www.blipbillboards.com/) to put the artwork on a digital billboard. Blip is a self-serve billboard network: you choose locations, set a budget, and upload an image. You pay when the ad plays, and there is no long-term contract.

Download the billboard image from this app and upload it to Blip. The QR code on that image opens your site with `billboard_id`, and the site registers the visit as described above. Billboard Manager keeps the catalog, the artwork, and the visits. Blip is where the image is shown.

## Configuration

The app reads environment variables. It does not read secrets from the image.

| File              | Used by                                                     |
| ----------------- | ----------------------------------------------------------- |
| `.env`            | `npm run dev`                                               |
| `.env.production` | `npm start`                                                 |
| `.env.example`    | Template committed to git. The other two files are ignored. |

### App

| Variable               | Required | Purpose                                                                                                 |
| ---------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`         | Yes      | Postgres connection string. Use any provider. Add `sslmode=require` when that provider expects TLS.     |
| `AUTH_JWT_SECRET`      | Yes      | HMAC secret for session tokens. At least 32 characters.                                                 |
| `S3_ENDPOINT`          | Yes      | S3 API the server calls. Inside Compose this is `http://seaweedfs:8333`.                                |
| `S3_BUCKET`            | Yes      | Bucket for artwork and generated billboard images.                                                      |
| `S3_ACCESS_KEY_ID`     | Yes      | S3 access key.                                                                                          |
| `S3_SECRET_ACCESS_KEY` | Yes      | S3 secret key.                                                                                          |
| `S3_PUBLIC_URL`        | Yes      | Base URL browsers use to load images. On your machine this is `http://127.0.0.1:8333/billboard-images`. |
| `S3_REGION`            | No       | Region sent to the S3 client. Defaults to `us-east-1`.                                                  |
| `PORT`                 | No       | Listen port. Defaults to `3000`.                                                                        |

`S3_ENDPOINT` must be reachable from the app. `S3_PUBLIC_URL` must be reachable from the browser. Those two values are often different.

### Local Postgres

Compose uses these three variables to create the database container. The app itself uses `DATABASE_URL`.

| Variable            | Purpose            |
| ------------------- | ------------------ |
| `POSTGRES_USER`     | Database user.     |
| `POSTGRES_PASSWORD` | Database password. |
| `POSTGRES_DB`       | Database name.     |

## Run it

### On your machine

Development:

```bash
npm run dev
```

Production stack, using `.env.production`:

```bash
npm start
```

That command is `docker compose --env-file .env.production up -d --build`. Compose still starts a local Postgres container. The app connects to the database named in `DATABASE_URL`, so that string can point at any Postgres provider.

### From the published image

Tags named like `v1.2.3` publish `ghcr.io/chrisenytc/billboard-manager` for `linux/amd64` and `linux/arm64`. A stable tag is also published as `1.2.3`, `1.2`, `1`, and `latest`. A pre-release such as `v1.2.3-rc.1` is published under that version. The registry receives an SBOM, BuildKit provenance, and a GitHub attestation.

```bash
docker run --rm -p 3000:3000 --env-file .env.production \
  ghcr.io/chrisenytc/billboard-manager:1.2.3
```

The container exits until the required variables above are set. `GET /health` returns `{ "ok": true }` without querying the database, and Docker uses that route as the liveness check.

```bash
gh attestation verify oci://ghcr.io/chrisenytc/billboard-manager:1.2.3 \
  --repo chrisenytc/billboard-manager
```

The first push creates the GitHub package and the workflow marks it public. If that step cannot, change the package visibility in the GitHub package settings.

### On Vercel

CI deploys this repository to Vercel after the checks pass.

1. Create a Vercel project for this repository.
2. Set the app variables from the table above. `DATABASE_URL` is your Postgres connection string. `S3_ENDPOINT` and `S3_PUBLIC_URL` must be reachable from Vercel and from browsers.
3. Add the GitHub Actions secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`.
4. Push to `main` for production. Pull requests receive a preview deployment.

Vercel runs the Next.js server. Migrations still run on the first database connection.

## Scripts

| Script                  | What it does                                                                |
| ----------------------- | --------------------------------------------------------------------------- |
| `npm run dev`           | Build and start Compose for development.                                    |
| `npm start`             | Build and start Compose with `.env.production`.                             |
| `npm run build`         | Production Next.js build. The Docker image runs this too.                   |
| `npm run start:next`    | Run the standalone server on the host. The UI tests use this.               |
| `npm run lint`          | Biome lint.                                                                 |
| `npm run format`        | Biome lint with fixes and formatting.                                       |
| `npm run typecheck`     | TypeScript without emitting files.                                          |
| `npm test`              | Unit tests.                                                                 |
| `npm run test:coverage` | Unit tests with coverage.                                                   |
| `npm run test:ui`       | Playwright tests. They build the app and expect Postgres at `DATABASE_URL`. |
| `npm run db:generate`   | Generate a Drizzle migration from `db/schema.ts`.                           |
| `npm run db:migrate`    | Apply migrations with Drizzle Kit. The running app also migrates itself.    |

Unit tests cover passwords, session tokens, form rules, billboard status, image sniffing, and route protection. The UI test signs in as the seeded administrator. The sign-in animation takes about six seconds, and the test waits for the dashboard heading.

## Further reading

Behavior that is easy to break is documented as TSDoc on the functions in `db/`, `lib/`, `proxy.ts`, and the server actions. [CONTRIBUTING.md](CONTRIBUTING.md) is the change process. [SECURITY.md](SECURITY.md) is how to report a vulnerability.

## License

[MIT](LICENSE)
