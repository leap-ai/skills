# Contributing to Leap Skills

We keep this repository focused and reliable. Every skill here must match real developer and creator demand and pass automated checks.

## Quality bar for a new skill

Before opening a pull request that adds a skill:

1. Follow the [Agent Skills specification](https://agentskills.io): place the skill at `skills/<skill-name>/SKILL.md` with `name` matching the directory name.
2. Reference only live public Leap models or presets verified against `https://api.tryleap.ai/v1/public/models`. Do not hardcode static dollar prices in prose; instruct the agent to read live `pricing` and call `quote`.
3. Enforce Leap's safety and billing rules: inspect `input_schema` first, quote before spending, show the exact quoted price and ask for confirmation before any paid run (unless the user already approved or set a budget), use fresh UUID `idempotency_key` values, and follow Leap's acceptable use policy.
4. Add evaluation scenarios in [evals/scenarios.md](evals/scenarios.md) and pass all local checks:

```sh
npm test
npm run validate
npm run check:live
```

## Security

Never commit API keys, tokens, private URLs, or customer media. See [SECURITY.md](SECURITY.md).
