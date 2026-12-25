# Leap REST API Reference

Base URL: `https://api.tryleap.ai`  
Auth: `x-api-key: $LEAP_API_KEY` or `Authorization: Bearer $LEAP_API_KEY` (get a key at https://app.tryleap.ai/go/api). API keys require paid credit on the workspace.  
OpenAPI spec: https://www.tryleap.ai/docs/openapi.json  
Docs: https://www.tryleap.ai/docs

Leap is not OpenAI-compatible. Every model and preset runs through `POST /v1/generations`.

## Key endpoints

| Method and path | Auth | Purpose |
| --- | --- | --- |
| `GET /v1/public/models` | None | List all public models and presets |
| `GET /v1/public/models/:creator/:name` | None | Read `status`, `pricing`, and `input_schema` |
| `POST /v1/files?filename=<name>` | Key (`generations:write`) | Upload an image up to 4 MB (raw bytes + `content-type`) -> `file_...` |
| `POST /v1/uploads` | Key (`generations:write`) | Step 1 of video/audio upload -> returns `id`, `upload_url`, `upload_headers` |
| `POST /v1/uploads/:id/complete` | Key (`generations:write`) | Step 3 of video/audio upload (body `{}`) -> returns usable `file_...` ID |
| `POST /v1/quotes` | Key (`generations:read`) | Validate input and return exact `cost_usd` and `hold_usd` |
| `POST /v1/generations` | Key (`generations:write`) | Start a run (`idempotency-key` header recommended; optional `prefer: wait=60`) |
| `GET /v1/generations/:id` | Key (`generations:read`) | Poll status (`prefer: wait=60` long-polls up to 60 s) |
| `POST /v1/generations/:id/outputs/:index/file` | Key (`generations:write`) | Keep an output as a reusable `file_...` ID |
| `POST /v1/generations/:id/cancel` | Key (`generations:write`) | Cancel a running job and release hold |
| `GET /v1/credits` | Key (`generations:read`) | Read `available_usd` and `held_usd` |

## 3-step upload for local video or audio

Local video and audio files cannot be sent as base64 over MCP `upload_file`. Upload them in three REST steps (this requires `LEAP_API_KEY`, even if you signed in to MCP with browser OAuth):

```bash
# Step 1: Request a signed upload slot with the file's exact byte size
UPLOAD=$(jq -nc --argjson bytes "$(wc -c < clip.mp4)" \
    '{filename:"clip.mp4",content_type:"video/mp4",bytes:$bytes}' |
  curl -fsS https://api.tryleap.ai/v1/uploads \
    -H "x-api-key: $LEAP_API_KEY" \
    -H "content-type: application/json" \
    -d @-)

UPLOAD_ID=$(printf '%s' "$UPLOAD" | jq -r '.id')
UPLOAD_URL=$(printf '%s' "$UPLOAD" | jq -r '.upload_url')

# Step 2: PUT raw bytes to upload_url with the exact upload_headers (no x-api-key)
printf '%s' "$UPLOAD" |
  jq -r '.upload_headers | to_entries[] | "header = \"\(.key): \(.value)\""' |
  curl -fsS -K - -T clip.mp4 "$UPLOAD_URL"

# Step 3: Finalize the upload to get the usable file_... ID
FILE_ID=$(curl -fsS -X POST "https://api.tryleap.ai/v1/uploads/$UPLOAD_ID/complete" \
  -H "x-api-key: $LEAP_API_KEY" \
  -H "content-type: application/json" \
  -d '{}' | jq -r '.id')
```

Always send every header returned in `upload_headers` on Step 2, and do not forward `x-api-key` to `upload_url`.

## Minimal REST flow (quote, approve, run, download file)

```bash
# 1. Inspect schema and pricing (no key required)
curl -fsS https://api.tryleap.ai/v1/public/models/leap/voice-over@1 | jq '{status, pricing, required: .input_schema.required}'

# 2. Quote and show cost_usd to the user for confirmation before spending
curl -fsS https://api.tryleap.ai/v1/quotes \
  -H "x-api-key: $LEAP_API_KEY" \
  -H "content-type: application/json" \
  -d '{"model":"leap/voice-over@1","input":{"text":"Fresh coffee roasted daily.","voice":"Iris"}}'

# 3. After user confirmation, generate with a fresh UUID idempotency-key
IDEM=$(uuidgen 2>/dev/null || python3 -c 'import uuid; print(uuid.uuid4())')
GEN=$(curl -fsS https://api.tryleap.ai/v1/generations \
  -H "x-api-key: $LEAP_API_KEY" \
  -H "idempotency-key: $IDEM" \
  -H "prefer: wait=60" \
  -H "content-type: application/json" \
  -d '{"model":"leap/voice-over@1","input":{"text":"Fresh coffee roasted daily.","voice":"Iris"}}')

# 4. Poll GET /v1/generations/<id> with prefer: wait=60 while status is "queued" or "running"
GEN_ID=$(printf '%s' "$GEN" | jq -r '.id')
while [ "$(printf '%s' "$GEN" | jq -r '.status')" = "queued" ] || [ "$(printf '%s' "$GEN" | jq -r '.status')" = "running" ]; do
  GEN=$(curl -fsS "https://api.tryleap.ai/v1/generations/$GEN_ID" \
    -H "x-api-key: $LEAP_API_KEY" \
    -H "prefer: wait=60")
done
# 5. Confirm status is "succeeded", then download output URL WITHOUT sending x-api-key
OUT_URL=$(printf '%s' "$GEN" | jq -r 'select(.status == "succeeded") | .output[0].url')
curl -fsSL "$OUT_URL" -o narration.mp3
```

## Error handling

Errors return `{"error":{"type","code","message","param","request_id"}}`. Failed runs cost `$0`.

- `400`: Fix `param` against live `input_schema`.
- `401` / `403`: Check `LEAP_API_KEY` and key scopes (`generations:read`, `generations:write`).
- `402`: Workspace needs credit (`insufficient_credit` or `top_up_required`). API keys require paid credit; tell the user to add credit at https://app.tryleap.ai.
- `409`: Request body changed for an existing `idempotency-key`. Generate a new UUID for a new input.
- `422`:
  - `sexualized_real_person`: Policy refusal, not billed. Do not bypass.
  - `person_approval_required`: Not billed. Ask the user to approve the photo in Leap Studio, then retry.
- `429` / `5xx`: Respect `Retry-After` or back off, then retry with the **same** `idempotency-key`.
