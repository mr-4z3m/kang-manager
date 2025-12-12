#!/bin/sh
set -e

# Construct DATABASE_URL if not present
if [ -z "$DATABASE_URL" ]; then
  export DATABASE_URL=postgres://${DB_USER}:${DB_PASSWORD}@${DB_HOST}:${DB_PORT:-5432}/${DB_NAME}
fi

npm run migrate up -- --no-verbose

# Exec the main container command
exec "$@"
