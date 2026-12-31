#!/usr/bin/env bash
# Çalışma alanını bağlamadan yalnızca gerekli kaynakları geçici konteynere gönder.
set -euo pipefail
cd "$(dirname "$0")/.."
tar -cf - index.html home FormaStudio.html team.mjs content.mjs presets.js art.js model.js experience.js engine.js \
  export.js backup.js mail.js service.js tests/{team,commerce}.mjs tests/fixtures/capacity.mjs |
docker run --rm -i --network none --tmpfs /capacity:rw,size=8m \
  -e TMPDIR=/capacity -e FORMA_CAPACITY_TEST=tmpfs -w /app node:24-bookworm-slim \
  sh -ec 'tar -xf -
    node --test --test-concurrency=1 --test-name-pattern="SQLite alanı|SQLite kapasitesi|Panel geçmişi için" tests/team.mjs tests/commerce.mjs'
