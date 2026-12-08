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

# Les vérifications portent sur les fichiers suivis par git ou non ignorés : ni node_modules, ni .env.local.
step "aucun test neutralisé" bash -c '
  ! git grep -I --untracked -nE "\.(skip|only|fixme|todo|skipIf|runIf|fails)\b|\b(xit|xtest|xdescribe|fit|fdescribe)\s*\(" -- \
    "*.test.*" "*.spec.*" "e2e/**"'
step "critères couverts" bash -c '
  [ -f docs/spec.md ] || exit 0
  manquants=0
  for id in $(grep -oE "CA-[0-9]+" docs/spec.md | sort -u); do
    # L identifiant doit figurer dans le titre d un test, pas dans un commentaire.
    grep -rqE "test(\.[a-z]+)*\(\s*[\"\x27\`][^\"\x27\`]*\b$id\b" e2e || { echo "Aucun test e2e intitulé $id"; manquants=1; }
  done
  exit $manquants'
step "aucun secret" bash -c '
  motifs="sk_(live|test)_[0-9A-Za-z]{16,}|whsec_[0-9A-Za-z]{16,}|AKIA[0-9A-Z]{16}|gh[pousr]_[0-9A-Za-z]{30,}|xox[baprs]-[0-9A-Za-z-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|postgres(ql)?://[^:/@[:space:]]+:[^@[:space:]]+@"
  trouves=$(git grep -I --untracked -nE "$motifs" -- . ":!package-lock.json" ":!scripts/gate.sh" | grep -vE "@(localhost|127\.0\.0\.1)\b|://u:p@|\$\{")
  [ -z "$trouves" ] || { echo "$trouves"; exit 1; }'
step "dépendances sûres" npm audit --omit=dev --audit-level=high
step "types"             bash -c "npx next typegen && npx tsc --noEmit"
step "lint"              npx eslint --max-warnings 0
step "migrations à jour" bash -c '
  # Dans une copie : la barrière constate, elle n écrit jamais de migration à votre place.
  tmp=.drizzle-check; rm -rf "$tmp"; cp -r drizzle "$tmp" || exit 1
  out=$(DRIZZLE_OUT="./$tmp" npx drizzle-kit generate 2>&1); code=$?
  rm -rf "$tmp"
  [ $code -eq 0 ] && echo "$out" | grep -q "No schema changes" && exit 0
  echo "$out" | tail -n 5
  echo "Le schéma a changé sans migration : lancez npm run db:generate, relisez le SQL produit, puis relancez."
  exit 1'
step "tests et couverture" npx vitest run --coverage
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
