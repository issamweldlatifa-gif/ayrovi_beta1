# G1 isolated application validation (not a deployment procedure)

Prerequisites: Node 22/npm10, Python3, lockfile dependencies, local native build toolchain/headers if prebuilds are not used. The `.cache` source/dependencies are ephemeral and not part of this package. No real DB, credentials or uploads belong here.

From the original repository, select a NEW ignored copy directory:

```sh
python scripts/architecture/run_g1_catalogue_validation.py prepare --worktree "$PWD/.cache/g1-recheck/worktree"
# In that copy only, clean installer environment:
cd .cache/g1-recheck/worktree
env -i PATH="$PATH" HOME="$PWD/../home" npm ci --ignore-scripts --no-audit --no-fund --registry=https://registry.npmjs.org
# If needed, native SQLite only, using available local Node headers:
env -i PATH="$PATH" HOME="$PWD/../home" npm_config_nodedir=/usr/local npm_config_build_from_source=true PYTHON=/usr/bin/python3 npm rebuild better-sqlite3 --offline
cd ../../..
python scripts/architecture/run_g1_catalogue_validation.py run --worktree "$PWD/.cache/g1-recheck/worktree" --output "$PWD/build-out/g1-recheck-new"
python -m unittest discover -s tests/architecture-g1 -p 'test_*.py' -v
```

Do not substitute production paths or run the server on live data. `prepare` refuses an existing destination and copies current Git-visible bytes, including dirty/untracked source, not `.git` or `.env`. `run` refuses missing copy marker/application drift/existing report destination; application parity is checked for src/shared/client/web/package/lock/main Vitest config. It overlays the three test-only harness files, starts a clean allowlisted environment with a network-denial preload, and keeps raw JSON/logs. Root `tests/*.test.ts` discovery skips this characterization suite unless G1_ISOLATED_ROOT is set; use the dedicated guarded runner to execute it. Guard is not an OS security sandbox; don't use untrusted test code. No lifecycle script from other installed packages was run by this delivery's setup.

Known-gap tests intentionally assert existing insecure initialization/health behavior. Their green status is proof of a gap, NOT acceptance and NOT a test to preserve after a future approved fix. After an approved fix they must be replaced with protective assertions. Whole application source must remain untouched until then.

Synthetic row data in test reports are fixtures only. Source path/trace reports are not production schema inventory or formal authorization proofs. Existing backup fixture tests QatafoDatabase reopen, not a complete HTTP deployment restore.
