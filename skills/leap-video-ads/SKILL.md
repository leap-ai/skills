---
name: leap-video-ads
license: MIT
description: Create product video ads, studio product motion clips, UGC presenter video ads, faceless narrated videos, and image-to-video ad shots using Leap. Use when asked to turn a product photo or script into a video ad for TikTok, Reels, YouTube Shorts, or Meta ads.
---

# Leap Video Ads

Turn a product photo or ad script into a finished `.mp4` ad clip using Leap's video ad presets and flagship video models (`kling/kling-4.0`, `alibaba/happy-wan-prime`, `black-forest-labs/flux-3-max-video`, `google/veo-3.1-fast`, and Leap's native ad presets).

Do not use this skill for still product photos (use `leap-product-photos`), standalone voice or music tracks (use `leap-voice-and-music`), or general non-ad media (use `leap`).

## Pick the right preset or model

Always inspect live `status`, `pricing`, and `input_schema` via `get_model` (MCP) or `GET https://api.tryleap.ai/v1/public/models/<id>` (REST) before running. Prefer `status: "stable"` entries when you need fixed production inputs.

| Goal | Preset or model ID | Key inputs |
| --- | --- | --- |
| Product video ad with voice-over and soft music (default, stable) | `leap/product-ad@2` | `product` (file ID), `line` (spoken script, max 120 chars), `style` (`studio`, `splash`, `nature`, `luxury`, `launch`), `voice` (`warm`, `energetic`, `calm`, `deep`), `aspect_ratio` (`9:16`, `16:9`), `duration` (`6`, `8`) |
| Studio product motion clip (preview, 12 moves; stable: `leap/product-video@1`) | `leap/product-video@3` | `product` (file ID), `motion` (`turntable`, `light-sweep`, `push-in`, `orbit`, `crane`, `levitate`, `liquid-wrap`, `pour`, and more), `backdrop` (`own-color`, `white`, `black`), `duration` (`5`, `10`), `resolution` (`720p`, `1080p`), `audio` |
| UGC presenter holding product and speaking line (preview) | `leap/ugc-video@4` | `product` (file ID), `line` (spoken script, 40 to 120 chars), `creator`, `age`, `skin`, `look`, `setting`, `tone`, `aspect_ratio` |
| Faceless narrated ad or short with captions (preview, 30s or 60s) | `leap/faceless@1` | `script`, `style`, `voice`, `captions` (`none`, `bold`, `karaoke`, `clean`), `aspect_ratio`, `duration` (`30`, `60`) |
| Flagship motion with start and end frames | `kling/kling-4.0` | `prompt`, `duration` (`5`, `10`, `15`), optional `first_frame`, optional `last_frame`, `aspect_ratio`, `resolution` (`720p`, `1080p`, `4k`) |
| Flagship cinematic motion with audio | `alibaba/happy-wan-prime` | `prompt`, `duration` (`5`, `10`, `15`), optional `first_frame`, optional `last_frame`, `aspect_ratio`, `resolution` (`480p`, `720p`, `1080p`), `audio` |
| Long flagship clips (5 to 20s) with audio | `black-forest-labs/flux-3-max-video` | `prompt`, `duration` (`5`..`20`), optional `first_frame`, optional `last_frame`, `aspect_ratio`, `resolution`, `audio` |
| Lower-cost scene or image-to-video with audio | `google/veo-3.1-fast` | `prompt`, optional `first_frame` (file ID), `aspect_ratio`, `duration` (`4`, `6`, `8`), `resolution`, `audio` |

## Step-by-step workflow

1. **Lock the brief before quoting.** Confirm:
   - Source product photo (local path or `file_...` ID), or full script for `leap/faceless@1`.
   - Target format: vertical `9:16` (TikTok, Reels, Shorts) or landscape `16:9` (YouTube, web).
   - Spoken `line` within live schema limits:
     - `leap/product-ad@2`: maximum 120 characters (about 15 words for 6 seconds, 20 words for 8 seconds).
     - `leap/ugc-video@4`: 40 to 120 characters.
2. **Inspect the live schema.** Call `get_model` (MCP) or `GET /v1/public/models/<id>` (REST). Read exact field names, character limits, and allowed enum values.
3. **Upload the product photo (if needed).**
   - MCP: call `upload_file` (images up to 3 MB base64, or 4 MB by public `https://` URL) and use the returned `file_...` ID.
   - REST: `POST https://api.tryleap.ai/v1/files?filename=product.png` with raw image bytes (up to 4 MB).
   - If chaining from a photo generated earlier in the session, call `keep_output` (`POST /v1/generations/:id/outputs/:index/file`) to turn that image into a `file_...` ID.
4. **Quote and get explicit approval.** Always call `quote` (MCP) or `POST /v1/quotes` (REST), show the model/preset ID, duration, resolution, aspect ratio, and exact `cost_usd`, and wait for explicit confirmation before spending credit (unless the user already approved the exact spend or set a budget cap).
5. **Start the run with a fresh UUID `idempotency_key`.**
   - Video generation takes approximately 1 to 5 minutes.
   - MCP: call `generate`, then poll `get_generation(wait: 50)` in a loop until `status` reaches `succeeded`, `failed`, or `canceled`.
   - REST: call `POST /v1/generations` with `idempotency-key: <uuid>` (and optional `webhook` in servers), then long-poll `GET /v1/generations/<id>` with `prefer: wait=60`.
   - Never call `generate` a second time to check status.
6. **Save the finished video locally.** Download the signed `.mp4` URL to disk (default `./leap-outputs/`) **without** sending `x-api-key` or `Authorization`. Confirm the file exists and is non-empty.
7. **Report results.** Return the local `.mp4` path, output URL (valid for 24 hours), exact cost, and `studio_url`. If the video is silent and needs sound effects or ambience, offer `hkust/mmaudio-v2` via `leap-voice-and-music`.

## Multi-step ad recipe (photo -> video ad)

When the user starts with a rough phone snapshot:

1. Clean or stage the product shot first with `leap-product-photos` (`leap/packshot@1` or `leap/product-photo@1`).
2. Promote the winning image with `keep_output` to get a workspace `file_...` ID.
3. Pass that `file_...` ID into `leap/product-ad@2` (narrated ad), `leap/product-video@3` (studio motion), or `google/veo-3.1-fast` (`first_frame`).

## Guardrails

- Never fabricate deceptive celebrity endorsements, fake customer reviews, or unverified medical or income claims. Follow https://app.tryleap.ai/legal/acceptable-use.
- Failed runs cost `$0`. If a run fails, read `error`, adjust inputs, and start a fresh run with a new UUID `idempotency_key`.

## Links

- Product ad recipe: https://www.tryleap.ai/recipes/product-ad
- Product video recipe: https://www.tryleap.ai/recipes/product-video
- UGC video ad recipe: https://www.tryleap.ai/recipes/ugc-video
- UGC ads solution: https://www.tryleap.ai/solutions/ugc-ads
- Photo to video guide: https://www.tryleap.ai/docs/examples/photo-to-video
