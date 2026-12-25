#!/usr/bin/env bash
# Comprueba, compila y publica la web en el servidor.  Uso: bash deploy/publicar.sh <alias ssh>
set -euo pipefail
cd "$(dirname "$0")/.."
destino=${1:?falta el alias ssh del servidor} raiz=/srv/h1756/rentas version=$(date -u +%Y%m%d%H%M%S)
node node_modules/astro/bin/astro.mjs sync
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run
node node_modules/astro/bin/astro.mjs build
tar -cf - dist deploy | ssh -o BatchMode=yes "$destino" "set -e
  sudo mkdir -p $raiz/$version
  sudo tar -xf - --no-same-owner -C $raiz/$version
  sudo env RELEASE=$version docker compose -f $raiz/$version/deploy/compose.production.yml up -d --build --wait --wait-timeout 90"
echo "Publicada la versión $version."
echo "Para volver a otra, en el servidor: sudo env RELEASE=<versión> docker compose -f $raiz/<versión>/deploy/compose.production.yml up -d --build"
