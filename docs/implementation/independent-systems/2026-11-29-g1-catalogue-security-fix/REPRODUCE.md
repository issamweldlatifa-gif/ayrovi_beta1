# Guarded reproduction (not a production procedure)

Use the repository runner with a NEW ignored copy directory and NEW build-out report destination. `prepare` copies current Git-visible dirty/untracked source, never `.git` or `.env`; run only the prepared copy. See previous G1 Catalogue validation REPRODUCE.md for isolated dependency installation/native build commands. Existing locked node_modules was reused by symlink in this session; no new install or lock mutation.

```sh
python scripts/architecture/run_g1_catalogue_validation.py prepare --worktree "$PWD/.cache/g1-security-recheck/worktree"
# Install the locked dependencies in that copy only with lifecycle scripts ignored,
# then rebuild better-sqlite3 only if required, with local Node headers/offline.
python scripts/architecture/run_g1_catalogue_validation.py run --worktree "$PWD/.cache/g1-security-recheck/worktree" --output "$PWD/build-out/g1-security-recheck-new"
```

The default expanded selection has a known preexisting schema-review failure at order_refunds.account_id in this baseline; do not call it green, edit the backlog automatically, or remove the test to mask it. The focused invocation uses the same dedicated config/environment and filters to `tests/g1-catalogue-security.test.ts tests/g1-catalogue-characterization.test.ts`; reports prove114/114passed. All runs must keep NODE_ENV=test,DATABASE_PATH=:memory:,G1_ISOLATED_ROOT=<copy>,NODE_OPTIONS=--require=<copy>/tests/setup/g1-offline-guard.cjs, clean allowlisted env, no .env, ZAYROVI_BACKGROUND_JOBS=off, BACKUP_INTERVAL_HOURS=0. The copied test config pins credential/provider blanks and test admin fixture credentials.

Run `npm run audit:database` only in the same guarded disposable environment. It exports schema metadata to its .cache directory, no real database is accepted by the script. Copy reports out before the cache expires. Tests create temporary synthetic SQLite/WAL fixtures only. Python tooling tests: `python -m unittest discover -s tests/architecture-g1 -p 'test_*.py' -v`.

`evidence/run_negative_control.py` is the exact executed control script, tied to this workspace's explicit disposable paths. It swaps ONLY four files in the prepared copy for sealed before-bytes, runs new tests (expected nonzero), audits schema, and restores the patched bytes in finally. It MUST NOT be redirected to the actual repository or any deployment. Old source is evidence, not permission to reintroduce a vulnerability.

Original can(), Catalogue seed functions/definitions and canCatalogue() were byte-compared before/after; defaults for non-Catalogue guards stay enabled. No independent membership/session policy, schema migration, deployment, or G1closure is implied.
