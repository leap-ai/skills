---
name: leap-product-photos
license: MIT
description: Generate studio packshots, styled product photos, lifestyle scenes, creator-holding-product photos, and paid-social static ads from a product photo using Leap. Use when asked for product photography, ecommerce listing photos, Shopify/Amazon packshots, product scenes, UGC product photos, or static product ad creatives.
---

# Leap Product Photos

Turn one product photo into store-ready packshots, styled scenes, creator photos, or static social ads while keeping the product and its label accurate.

Do not use this skill for animated video ads (use `leap-video-ads`), narration or music (use `leap-voice-and-music`), or general non-product images (use `leap`).

## Pick the right preset

Check live `status`, `pricing`, and `input_schema` via `get_model` (MCP) or `GET https://api.tryleap.ai/v1/public/models/<id>` (REST) before running. Prefer `status: "stable"` presets when you need fixed production inputs.

| Goal | Preset or model ID | Key inputs |
| --- | --- | --- |
| Styled product scene (default, stable) | `leap/product-photo@1` | `product` (file ID), `scene` (`pedestal`, `kitchen`, `nature`, `color`, `luxury`, `beach`, `holiday`, `winter`), `aspect_ratio` (`3:4`, `1:1`, `9:16`, `16:9`), `n` |
| Clean marketplace or studio packshot (preview, 12 looks) | `leap/packshot@1` | `product` (file ID), `look` (`mix`, `hero`, `white`, `dark`, `pedestal`, `own-color`, `floating`, `flat-lay`, and more), `aspect_ratio` (`1:1`, `4:5`, `3:4`, `9:16`, `16:9`), `n` |
| Product in lifestyle or ad environments (preview) | `leap/product-scenes@1` | `product` (file ID), `scene` (`mix`, `home`, `origin`, `sunlit`, `landmark`, `color`, `outdoors`, `ingredients`, and more), `aspect_ratio` (`1:1`, `4:5`, `3:4`, `16:9`, `9:16`, and more), `n` |
| Creator holding or using the product (preview; stable: `leap/ugc-creator-photo@1`) | `leap/ugc-creator-photo@2` | `product` (file ID), `shot` (`selfie`, `mirror`, `using`), `setting`, `expression`, `creator`, `persona`, `aspect_ratio` (`9:16`, `3:4`, `1:1`), `n` |
| Paid-social static ad creatives (preview, 12 hooks) | `leap/ad-pack@1` | `product` (file ID), `angle`, `headline`, `cta`, `aspect_ratio` (`4:5`, `9:16`, `1:1`, `16:9`), `n` |
| Custom multi-image edit or compositing (flagship) | `google/nano-banana-3` | `images` (file IDs), `prompt`, `aspect_ratio` |
| Fast flagship image generation and editing | `black-forest-labs/flux-3.1-image` | `images` (file IDs), `prompt`, `aspect_ratio` |

## Step-by-step workflow

1. **Confirm the source product image.** Ask for a local file path or workspace `file_...` ID if none was provided. Prefer a sharp, well-lit photo where the product label is readable.
2. **Inspect the live schema.** Call `get_model` (MCP) or `GET /v1/public/models/<preset>` (REST) to read the exact allowed enum values for `scene`, `look`, `angle`, and `aspect_ratio`. Never guess enum strings.
3. **Upload the product photo.**
   - MCP: call `upload_file` (images up to 3 MB base64, or 4 MB by public `https://` URL) and capture the returned `file_...` ID.
   - REST: upload raw image bytes (up to 4 MB) to `POST https://api.tryleap.ai/v1/files?filename=product.png` with `content-type: image/png` (or `image/jpeg` / `image/webp`).
   - Pass the `file_...` ID in the `product` field. Never pass a raw URL.
4. **Match aspect ratio to both the channel and the chosen preset's schema.**
   - Marketplace / Amazon / Shopify listing: `1:1` (or `4:5` on `leap/packshot@1` and `leap/product-scenes@1`; use `3:4` or `1:1` on `leap/product-photo@1`, which does not accept `4:5`).
   - Meta / Instagram feed ad: `4:5` on `leap/ad-pack@1` or `leap/packshot@1`; `3:4` or `1:1` on `leap/product-photo@1` and `leap/ugc-creator-photo@2`.
   - Stories / Reels / TikTok: `9:16`.
   - Website hero banner: `16:9`.
5. **Quote and ask before spending.** Call `quote` (MCP) or `POST /v1/quotes` (REST) with the exact model and input. Show the exact `cost_usd` and any `note`, and ask the user to confirm before starting the run (unless the user already approved the spend or set a budget cap).
6. **Generate with a fresh UUID `idempotency_key`.**
   - MCP: call `generate`, then poll `get_generation(wait: 50)` until `status` is `succeeded`, `failed`, or `canceled`.
   - REST: call `POST /v1/generations` with `idempotency-key: <uuid>` and `prefer: wait=60`, then long-poll `GET /v1/generations/<id>` if still `running`.
7. **Save finished files to disk.** Download every image in `outputs` / `output` to the requested output folder (default `./leap-outputs/`) **without** forwarding `x-api-key` or `Authorization` headers to the signed download URL. Confirm each saved file is non-empty.
8. **Report back.** Share local file paths, exact cost, and `studio_url`. If the user wants a video ad from the winning shot, offer to chain it via `keep_output` and `leap-video-ads`.

## Quality tips

- Start with `n: 1` or `n: 2` to check framing and label accuracy before ordering larger packs.
- Use `leap/packshot@1` with `look: "white"` or `look: "hero"` when exact packaging text matters most.
- Use `leap/product-photo@1` when you need a `stable` production preset ID.
- Never invent product claims or brand trademarks in `headline` or `cta` unless the user supplied them.
- Follow Leap's acceptable use policy: https://app.tryleap.ai/legal/acceptable-use.

## Links

- Product photo recipe: https://www.tryleap.ai/recipes/product-photo
- Packshot recipe: https://www.tryleap.ai/recipes/packshot
- Product scenes recipe: https://www.tryleap.ai/recipes/product-scenes
- Ecommerce studio: https://www.tryleap.ai/solutions/ecommerce
- API docs: https://www.tryleap.ai/docs
