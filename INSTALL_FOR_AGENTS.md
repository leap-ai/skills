# Install Leap Skills (For Agents)

Follow the steps below to install `leap-ai/skills` non-interactively for your runtime.

## 1. Detect runtime and install skills

- **Cross-agent (`npx skills`):**

  ```sh
  npx --yes skills add leap-ai/skills -y --agent claude-code
  ```

  Replace `claude-code` with `codex`, `cursor`, or another supported agent.

- **GitHub CLI (`gh` 2.90+):**

  ```sh
  gh skill install leap-ai/skills --all --agent claude-code
  ```

  Replace `claude-code` with `codex`, `cursor`, `github-copilot`, or another supported agent.

- **Claude Code plugin (installs all 4 skills and registers the Leap MCP server):**

  ```sh
  claude plugin marketplace add leap-ai/skills
  claude plugin install leap@leap
  ```

  If a marketplace named `leap` was previously added from `www.tryleap.ai`, run `claude plugin marketplace remove leap` first.

- **Codex plugin (installs all 4 skills and registers the Leap MCP server):**

  ```sh
  codex plugin marketplace add leap-ai/skills
  codex plugin add leap@leap
  ```

- **Gemini CLI extension (installs all 4 skills and registers the Leap MCP server):**

  ```sh
  gemini extensions install https://github.com/leap-ai/skills --consent --skip-settings
  ```

  Then ask the user to run `gemini extensions config leap`. The command asks for a Leap API key, and Gemini CLI keeps the key in the system keychain.

- **Cursor (skills only):**

  ```sh
  npx --yes skills add leap-ai/skills -y --agent cursor
  ```

## 2. Verify installed skills

Confirm these four `SKILL.md` files exist in your agent's skills folder:

- `leap/SKILL.md`
- `leap-product-photos/SKILL.md`
- `leap-video-ads/SKILL.md`
- `leap-voice-and-music/SKILL.md`

## 3. Connect Leap

If you installed the Claude Code or Codex plugin above, the Leap MCP server is already registered — skip manual `mcp add` and sign in when prompted. The Gemini CLI extension registers the server too, and it connects with the API key from its settings.

Otherwise, choose one connection path:

1. **MCP with browser OAuth (Claude Code or Codex, skills-only install):**
   - Claude Code: `claude mcp add --transport http leap https://app.tryleap.ai/api/mcp`
   - Codex: `codex mcp add leap --url https://app.tryleap.ai/api/mcp`
2. **MCP with API key (Cursor — browser OAuth is not supported in Cursor yet):**

   ```json
   {
     "mcpServers": {
       "leap": {
         "url": "https://app.tryleap.ai/api/mcp",
         "headers": {
           "Authorization": "Bearer ${env:LEAP_API_KEY}"
         }
       }
     }
   }
   ```

3. **REST API key (scripts or headless runs):**
   - Ask the user to create a key at `https://app.tryleap.ai/go/api` and export `LEAP_API_KEY`. API keys require paid credit on the workspace.
   - Never ask the user to paste secrets into tracked files, logs, or commit history.

## 4. Zero-cost smoke check

Verify live connectivity to Leap's public catalog without spending credit:

```sh
curl -fsS https://api.tryleap.ai/v1/public/models/leap/product-photo@1
```
