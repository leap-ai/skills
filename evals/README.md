# Skill Evals

Scenario tests for the four skills in `leap-ai/skills`.

## Why

Every skill in this repository must have explicit test scenarios and a verified result before it ships. Evals catch routing mistakes, stale model IDs, missing price confirmations, and unsafe file-handling regressions.

## Automated checks

Run offline validation, simulated end-to-end REST tests, and live public catalog schema checks:

```sh
npm test
npm run validate
npm run check:live
```

## Live agent rounds

1. Install `leap-ai/skills` into a clean temporary directory (see [INSTALL_FOR_AGENTS.md](../INSTALL_FOR_AGENTS.md)).
2. Run each scenario in [scenarios.md](scenarios.md) in a fresh agent session (Claude Code, Codex, or Cursor).
3. Score every rubric item as `pass` or `fail`. Record commit SHA, agent runtime, exact cost (if live generation was approved), and local output file path.
