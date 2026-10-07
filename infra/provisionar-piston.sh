#!/usr/bin/env bash
#
# Instala no Piston os pacotes das seis linguagens do contrato.
#
# Roda uma vez, com o motor temporariamente na rede que tem saída:
#
#   docker compose -f infra/docker-compose.yml \
#                  -f infra/docker-compose.provisionamento.yml up -d piston
#   bash infra/provisionar-piston.sh
#   docker compose -f infra/docker-compose.yml up -d --force-recreate piston
#
# As versões abaixo são as mesmas que `CatalogoDeLinguagens` declara. Se uma
# mudar aqui, mude lá — ou corrija por configuração em `Juiz:Versoes`, que é
# justamente o motivo de aquele campo existir. Um `GET /linguagens` que anuncia
# Python 3.10 enquanto o motor roda 3.12 é o tipo de mentira que só aparece
# quando um aluno usa sintaxe nova e leva erro de sintaxe sem entender por quê.

set -euo pipefail

MOTOR="${CBLEAGUE_PISTON:-http://localhost:2000}"

PACOTES=(
  "python 3.10.0"
  "node 18.15.0"
  "gcc 10.2.0"       # atende C e C++
  "dotnet 5.0.201"   # atende csharp.net
  "java 15.0.2"
)

echo "provisionando ${MOTOR}"

for pacote in "${PACOTES[@]}"; do
  read -r nome versao <<<"${pacote}"
  echo "  → ${nome} ${versao}"

  # O Piston responde 200 com `{"message": "..."}` quando o pacote já está
  # instalado. Não é erro, e falhar aqui tornaria o script não idempotente —
  # ou seja, impossível de rodar de novo depois de uma queda no meio.
  curl -fsS -X POST "${MOTOR}/api/v2/packages" \
    -H 'Content-Type: application/json' \
    -d "{\"language\":\"${nome}\",\"version\":\"${versao}\"}" \
    | sed 's/^/     /'
  echo
done

echo
echo "instalados:"
curl -fsS "${MOTOR}/api/v2/runtimes"

echo
echo
echo "agora recrie o motor sem saída de rede:"
echo "  docker compose -f infra/docker-compose.yml up -d --force-recreate piston"
