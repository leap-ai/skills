# Leap Agent Skills

Official agent skills and MCP plugin for [Leap](https://www.tryleap.ai/developers?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_hero). Make images, product photos, video ads, voice-overs, music, sound effects, 3D models, and transcripts from one account and one balance.

Works with **Claude Code**, **Codex**, **Cursor**, **Gemini CLI**, and any agent that reads `SKILL.md` files.

## Real results made on Leap

| `leap` (`black-forest-labs/flux-2-pro`) | `leap-product-photos` (`leap/packshot@1`) | `leap-video-ads` (`leap/product-ad@2`) |
| :---: | :---: | :---: |
| [![Lemon tart on a marble cafe counter, made with FLUX.2 Pro on Leap](https://gpdiatw6a9ifgvnx.public.blob.vercel-storage.com/media/drop/model-lanes/ml-flux-exploring-tart.2c59c5c4.jpg)](https://www.tryleap.ai/models/black-forest-labs/flux-2-pro?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_sample_flux) | [![Hot sauce bottle in a red splash, made with Leap Packshot](https://gpdiatw6a9ifgvnx.public.blob.vercel-storage.com/media/drop/recipes-v2/packshot-02.e8f23ea8.jpg)](https://www.tryleap.ai/recipes/packshot?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_sample_packshot) | [![Perfume launch reveal video ad frame, made with Leap Product Ad](https://gpdiatw6a9ifgvnx.public.blob.vercel-storage.com/media/drop/recipes-v2/product-ad-02.still.b2a78197.jpg)](https://www.tryleap.ai/recipes/product-ad?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_sample_ad) |
| *"A slice of lemon tart on a marble café counter, soft morning window light, close-up food photo"* (`4:3`) | Product photo -> `look: "splash"`, `aspect_ratio: "4:5"` | Product photo -> `style: "launch"` ([watch clip with voice-over](https://www.tryleap.ai/recipes/product-ad?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_sample_ad)) |

## Install

Pick one command for your agent.

### Cross-agent (`npx skills` — Claude Code, Codex, Cursor, and more)

```sh
npx --yes skills add leap-ai/skills -y --agent claude-code
```

Replace `claude-code` with `codex`, `cursor`, or another supported agent, or run `npx skills add leap-ai/skills` interactively.

### GitHub CLI (`gh skill`)

```sh
gh skill install leap-ai/skills --all --agent claude-code
```

Replace `claude-code` with `codex`, `cursor`, `github-copilot`, or another supported agent.

### Claude Code plugin (skills + Leap MCP server)

Inside Claude Code:

```text
/plugin marketplace add leap-ai/skills
/plugin install leap@leap
```

Or from your terminal:

```sh
claude plugin marketplace add leap-ai/skills
claude plugin install leap@leap
```

If you previously added the `leap` marketplace from `www.tryleap.ai`, run `claude plugin marketplace remove leap` first.

### Codex plugin (skills + Leap MCP server)

```sh
codex plugin marketplace add leap-ai/skills
codex plugin add leap@leap
```

### Gemini CLI extension (skills + Leap MCP server)

```sh
gemini extensions install https://github.com/leap-ai/skills
```

Gemini CLI cannot sign in with your Leap account yet, so the extension uses an API key. Gemini CLI asks for the key when you install the extension. To set the key later, run `gemini extensions config leap`.

### Cursor

Install the skills into your Cursor folder:

```sh
npx --yes skills add leap-ai/skills -y --agent cursor
```

To connect Leap's MCP server in Cursor, add an API key header (Cursor does not support Leap browser OAuth yet):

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

See the [MCP setup guide](https://www.tryleap.ai/docs/mcp/connect?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_cursor) for details.

## Connect your Leap account

- **MCP OAuth (Claude Code and Codex):** If you installed the plugin above, Leap's MCP server (`https://app.tryleap.ai/api/mcp`) is already registered — skip manual `mcp add` and sign in when prompted.
- **API key (Cursor, Gemini CLI, REST scripts, or headless runs):** [Create a Leap API key](https://app.tryleap.ai/go/api?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_key) and export `LEAP_API_KEY` in your shell. API keys require paid credit on the workspace. Never commit keys to a repository.
- **Free schema checks:** Every skill can read live models, input schemas, and pricing rates from `https://api.tryleap.ai/v1/public/models` without a key.

## Included skills

| Skill | What it makes | Key presets and models |
| --- | --- | --- |
| [`leap`](skills/leap/SKILL.md) | Core workflow for images, video, audio, 3D models, transcripts, and API code | `google/nano-banana-3`, `black-forest-labs/flux-3.1-image`, `kling/kling-4.0`, `alibaba/happy-wan-prime`, `black-forest-labs/flux-3-max-video`, `meshy/meshy-7.5-text`, `tencent/hunyuan3d-3.6-text` |
| [`leap-product-photos`](skills/leap-product-photos/SKILL.md) | Studio packshots, styled product scenes, UGC creator shots, and static social ads | `leap/product-photo@1`, `leap/packshot@1`, `leap/product-scenes@1`, `leap/ugc-creator-photo@2`, `leap/ad-pack@1`, `google/nano-banana-3` |
| [`leap-video-ads`](skills/leap-video-ads/SKILL.md) | Product video ads with voice-over, studio motion clips, UGC video ads, and faceless clips | `leap/product-ad@2`, `leap/product-video@3`, `leap/ugc-video@4`, `leap/faceless@1`, `kling/kling-4.0`, `alibaba/happy-wan-prime`, `black-forest-labs/flux-3-max-video` |
| [`leap-voice-and-music`](skills/leap-voice-and-music/SKILL.md) | Voice-overs, expressive TTS, songs, commercial music, SFX, video soundtracks, and transcripts | `leap/voice-over@1`, `elevenlabs/eleven-v4`, `minimax/speech-2.8-hd`, `minimax/music-3`, `google/lyria-3.5`, `elevenlabs/sound-effects-v3`, `hkust/mmaudio-v2`, `elevenlabs/scribe-v2` |

## Try a prompt

After you install the skills and connect Leap, ask your agent:

```text
Turn ./bottle.jpg into two clean studio packshots with Leap and save them in ./outputs.
```

```text
Make a 6-second vertical product video ad from ./bottle.jpg with a warm voice-over and save the MP4 locally.
```

```text
Generate a voice-over from ./script.txt and a 30-second commercial music track with Leap. Save both files in ./audio.
```

Every skill inspects the live `input_schema` first, checks the quote, shows the exact price and asks for your confirmation before spending credit, and saves the finished file locally. Failed runs cost `$0`.

## More documentation

- [Cookbook (multi-step workflows)](COOKBOOK.md)
- [Install guide for agents](INSTALL_FOR_AGENTS.md)
- [Evaluation scenarios](evals/scenarios.md)
- [Leap TypeScript SDK (`@leap-ai/sdk`)](https://github.com/leap-ai/leap-js) · [Leap Python SDK (`leap-ai`)](https://github.com/leap-ai/leap-python)
- [Leap CLI (`@leap-ai/cli`)](https://github.com/leap-ai/cli) · [Homebrew tap](https://github.com/leap-ai/homebrew-tap)
- [App Templates (Next.js studio starter)](https://github.com/leap-ai/app-templates) · [Wallpapers AI](https://github.com/leap-ai/wallpapers-ai) · [Ambience (Chrome MV3)](https://github.com/leap-ai/ambience)
- [Leap (tryleap.ai)](https://www.tryleap.ai?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_home) · [Leap API docs](https://www.tryleap.ai/docs?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_docs)
- [All GitHub examples](https://www.tryleap.ai/docs/examples/github?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_examples)
- [Leap for developers](https://www.tryleap.ai/developers?utm_source=github&utm_medium=referral&utm_campaign=leap_skills&utm_content=readme_developers)

## Validate locally

```sh
npm test
npm run validate
npm run check:live
```

## Support and license

- Help: [www.tryleap.ai/docs/support](https://www.tryleap.ai/docs/support) or `support@mail.tryleap.ai`
- [Security policy](SECURITY.md) · [Acceptable use](https://app.tryleap.ai/legal/acceptable-use) · [Privacy policy](https://app.tryleap.ai/legal/privacy) · [Terms of service](https://app.tryleap.ai/legal/terms)
- Code and skill files are licensed under the [MIT License](LICENSE).
