#!/usr/bin/env bash
set -euo pipefail
set -f

deny() {
  echo "guard: $1" >&2
  exit 2
}

command -v jq >/dev/null || deny "jq is required for the agent guard hook"

input=$(cat)
tool=$(jq -r '.tool_name // ""' <<<"$input")
command=$(jq -r '.tool_input.command // ""' <<<"$input")
paths=$(jq -r '[.tool_input.file_path, .tool_input.path, .tool_input.glob] | map(select(. != null)) | .[]' <<<"$input")

end='([[:space:]"'\'';|&)>*?[]|$)'
env_file="(^|[[:space:]/=<\"'])\\.env(\\.[A-Za-z0-9_-]+)?$end"
example="\\.env\\.example$end"

secret_env() {
  grep -oE "$env_file" <<<"$1" | grep -vqE "$example"
}

dev_compose() {
  grep -qE '(^|[[:space:];&|])(docker[[:space:]]+compose|docker-compose)[[:space:]]' <<<"$1" &&
    ! grep -qE '(^|[[:space:]])(-f|--file)([[:space:]]|=)' <<<"$1" &&
    grep -qE '[[:space:]](up|down|stop|start|restart|rm|kill|pause|exec|run)([[:space:]]|$)' <<<"$1"
}

dev_db_container() {
  grep -qE 'docker[[:space:]]+(container[[:space:]]+)?(exec|stop|rm|kill|restart)[[:space:]].*aux-battles[-_]db' <<<"$1" ||
    grep -qE 'docker[[:space:]]+volume[[:space:]]+rm[[:space:]].*aux-battles' <<<"$1"
}

while IFS= read -r path; do
  if [[ -n $path ]] && secret_env "$path"; then
    deny "never read .env files; use .env.example for the variable names"
  fi
done <<<"$paths"

if [[ $tool == Bash ]]; then
  if secret_env "$command"; then
    deny "never read .env files or pass their values on the command line"
  fi
  if grep -qE '(:|-p[[:space:]]*|--port[= ])5433([^0-9A-Za-z]|$)' <<<"$command"; then
    deny "port 5433 is the developer's app database; use a disposable PostgreSQL container"
  fi
  if dev_compose "$command" || dev_db_container "$command"; then
    deny "that touches the developer's compose stack or its database; use a disposable PostgreSQL container"
  fi
  if grep -qE 'git[[:space:]]+add[^;&|]*\.impeccable' <<<"$command"; then
    deny "web/.impeccable is the user's private folder; never commit it"
  fi
fi
exit 0
