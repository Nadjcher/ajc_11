#!/usr/bin/env bash
# Barrière qualité : déterministe, zéro token. Rien n'est « terminé » tant qu'elle échoue.
# Usage : npm run gate   (depuis le dossier de l'app)
set -uo pipefail
cd "$(dirname "$0")/.."

[ -z "${PW_CHROMIUM_PATH:-}" ] && [ -x /opt/pw-browsers/chromium ] && export PW_CHROMIUM_PATH=/opt/pw-browsers/chromium

fail=0
step() {
  local name="$1"; shift
  local log; log="$(mktemp)"
  if "$@" >"$log" 2>&1; then
    echo "OK    $name"
  else
    echo "ECHEC $name"
    tail -n 40 "$log" | sed 's/^/      /'
    fail=1
  fi
  rm -f "$log"
}

# Interdits : tests sautés ou isolés.
step "aucun test sauté"  bash -c '! grep -rnE "\.(skip|only|fixme)\(" src e2e'
step "critères couverts" bash -c '
  [ -f docs/spec.md ] || exit 0
  manquants=0
  for id in $(grep -oE "CA-[0-9]+" docs/spec.md | sort -u); do
    grep -rqE "$id([^0-9]|\$)" e2e || { echo "Aucun test e2e pour $id"; manquants=1; }
  done
  exit $manquants'
step "types"             bash -c "npx next typegen && npx tsc --noEmit"
step "lint"              npx eslint --max-warnings 0
step "tests unitaires"   npx vitest run
step "build"             npx next build
step "tests e2e"         npx playwright test

if [ "$fail" -eq 0 ]; then
  # Témoin lu par le hook de fin de tour : ce code, dans cet état exact, a passé la barrière.
  racine=$(git rev-parse --show-toplevel 2>/dev/null)
  [ -n "$racine" ] && [ -f "$racine/.claude/hooks/empreinte.mjs" ] && node "$racine/.claude/hooks/empreinte.mjs" . > .gate-ok
  echo "GATE: VERT"
else
  rm -f .gate-ok
  echo "GATE: ROUGE"
fi
exit "$fail"
