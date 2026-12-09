#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/../.."
root=$(pwd -P)
selector=()
case "${1:-}" in
  --env) selector=(--env "${2:?Missing environment name}"); shift 2 ;;
  --env=*) selector=("$1"); shift ;;
esac

# Append a completion record only after Docker exits successfully. A failed
# producer in process substitution would otherwise be invisible to the caller.
complete=false
while IFS= read -r -d '' record; do
  if [[ -z $record ]]; then
    complete=true
  else
    export "$record"
  fi
done < <(
  docker run --rm --network none --read-only --cap-drop ALL \
    --security-opt no-new-privileges --user "$(id -u):$(id -g)" \
    -v "$root/infra:$root/infra:ro" \
    -e DEPLOY_ENV -e DOCA_ORIGIN -e DATA_DIR -e DOCA_FILE_STORE_ID \
    node:22-bookworm-slim node "$root/infra/deploy/compose.mjs" --emit-config \
    ${selector[@]+"${selector[@]}"} && printf '\0'
)
if [[ $complete != true ]]; then
  echo 'Deployment configuration could not be loaded' >&2
  exit 1
fi

if [[ -n ${DOCA_DATA_VOLUME:-} ]]; then
  mkdir -p -- "$DOCA_DATA_VOLUME"
fi
if [[ ${1:-} == validate ]]; then
  echo 'Configuration valid'
  exit 0
fi

override="compose.$DEPLOY_ENV.yaml"
files=(-f compose.yaml)
if [[ -f $override ]]; then
  files+=(-f "$override")
fi
exec docker compose --env-file "infra/env/$DEPLOY_ENV/doca.$DEPLOY_ENV.env" "${files[@]}" "$@"
