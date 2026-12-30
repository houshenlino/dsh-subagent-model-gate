# dsh-subagent-model-gate

A tiny per-model gate for subagent delegation in DeepSeek Harness.

It adds a **Subagent model gate** card to the **Plugins** page. For every model
in the live provider catalog you can choose:

- **Allow** — the subagent call runs normally.
- **Ask** — the call pauses for the normal DSH approval prompt. Rejecting it
  denies the call. This depends on the session approval policy: under **never**,
  an ask is denied instead of prompting.
- **Deny** — the call is rejected with a model-gate error.
- **Use default** — follow the card's default policy.
- **Search** — filter a large provider catalog (for example OpenRouter) by
  provider, model id, or display name.
- **Bulk provider actions** — allow, ask, deny, or clear every model under one
  provider at once. The gate reads the provider catalog live, so newly
  connected providers such as OpenRouter appear after a refresh.
- **OpenRouter upstream groups** — OpenRouter model ids such as
  `anthropic/claude-…` are grouped under their upstream provider. Each group
  expands and collapses separately.
- **Manual API model detection** — the **Detect new models** button checks
  configured provider API keys and their `/models` catalogs. It lists models
  not currently in the DSH catalog; after selection, **Write to model catalog**
  writes them through the config editor. API keys stay on the host and are
  never sent to the browser.

The policy is stored in `~/.dsh/subagent-model-gate.json` and read on every
`subagent` / `subagent_fork` call, so saving the card takes effect immediately
without a restart.

## Scope and limits

- Only calls whose arguments name `provider` and `model` are gated. A subagent
  that inherits the parent model has no model route in its arguments and is
  left alone.
- The gate covers `subagent` and `subagent_fork` tool calls. Model overrides
  inside a `workflow` script are not visible to `tools/pre-execute`, so they are
  not gated by this version.
- This plugin does not change the official subagent allowlist; it only decides
  whether a named route may run.

## Install

From npm:

```bash
dsh plugin --profile desktop add dsh-subagent-model-gate
```

From this directory:

```bash
dsh plugin --profile desktop add /absolute/path/to/dsh-subagent-model-gate
```

Then restart DSH. Open **Plugins → Subagent model gate** to configure it.
