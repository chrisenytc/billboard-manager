#!/bin/sh
# Fail before the server starts when a required variable is missing.
# Values are never printed.
set -eu

missing=0
for name in \
  DATABASE_URL \
  AUTH_JWT_SECRET \
  S3_ENDPOINT \
  S3_BUCKET \
  S3_ACCESS_KEY_ID \
  S3_SECRET_ACCESS_KEY \
  S3_PUBLIC_URL
do
  eval "value=\${$name-}"
  if [ -z "$value" ]; then
    echo "$name is required." >&2
    missing=1
  fi
done

if [ "$missing" -ne 0 ]; then
  exit 1
fi

if [ "${#AUTH_JWT_SECRET}" -lt 32 ]; then
  echo "AUTH_JWT_SECRET must be at least 32 characters." >&2
  exit 1
fi

exec "$@"
