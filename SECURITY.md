# Security

## Reporting

Report a vulnerability privately to the maintainer listed in [MAINTAINERS.md](MAINTAINERS.md). Do not open a public issue for an exploitable bug. Include the version or commit, the affected route, and a way to reproduce it.

## What the app already does

- Passwords are hashed with scrypt and a unique salt. A previous unsalted SHA-256 digest is still accepted and is replaced with scrypt on the next successful sign-in.
- Session cookies are HTTP-only. They are marked `Secure` when the request arrived over HTTPS.
- Session tokens are HS256 and expire after 12 hours. Production requires `AUTH_JWT_SECRET` to be at least 32 characters.
- Uploaded images are checked by magic bytes, not only by the browser-supplied type.
- Routes other than sign-in and visit registration require a verified session token.
- Creating a user ignores a client-supplied role and stores `USER`. Administrator accounts cannot be removed, and the last administrator cannot be demoted.

## What to configure

Set a unique `AUTH_JWT_SECRET` per environment. Change the seeded `admin` password after the first sign-in. Keep the database URL and the S3 secret out of git. `.env` and `.env.production` are ignored for that reason.

The published image does not contain those values. Pass them when the container starts. Release tags publish `linux/amd64` and `linux/arm64` images to GitHub Container Registry with an SBOM and a provenance attestation.

## Dependencies

`drizzle-kit` still depends on `@esbuild-kit/core-utils`, which asks for `esbuild` 0.18. That release is covered by GHSA-67mh-4wv8-2f99. `package.json` overrides that nested copy to `esbuild` 0.25.12, which is outside the advisory range. Do not run `npm audit fix --force`. That would downgrade `drizzle-kit`.
