#!/usr/bin/env bash
# Runs the hosted-relay tests against a throwaway PostgreSQL in Docker.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NAME=craftmcp-test-postgres
cleanup() { docker rm -f "$NAME" >/dev/null 2>&1 || true; }
trap cleanup EXIT
cleanup
docker run -d --name "$NAME" -p 127.0.0.1:55432:5432 -e POSTGRES_PASSWORD=test -e POSTGRES_DB=craftmcp postgres:17 >/dev/null
for _ in $(seq 1 60); do docker exec "$NAME" pg_isready -U postgres >/dev/null 2>&1 && break; sleep 1; done
sleep 1
cd "$ROOT/relay"
CRAFTMCP_TEST_DATABASE_URL=postgres://postgres:test@127.0.0.1:55432/craftmcp pnpm exec vitest run test/cloud.test.ts
