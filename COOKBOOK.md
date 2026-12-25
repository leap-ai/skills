# Leap Skills Cookbook

Worked prompts and multi-step flows for the four skills in `leap-ai/skills`.

## 1. Ecommerce packshots (`leap-product-photos`)

Prompt:

```text
Use leap-product-photos on ./ceramic-mug.jpg. Make 2 clean marketplace packshots in 1:1 on a pure white studio background and save them to ./out/packshots.
```

Expected agent sequence:

1. Inspect `leap/packshot@1` schema and pricing.
2. Upload `./ceramic-mug.jpg` -> `file_...`.
3. Quote `{ "product": "file_...", "look": "white", "aspect_ratio": "1:1", "n": 2 }`.
4. Show the exact quoted cost and ask for confirmation before running.
5. After confirmation, run with a fresh UUID `idempotency_key`, wait until `succeeded`, download both images to `./out/packshots/` without forwarding credentials, and report file paths, cost, and `studio_url`.

## 2. Photo to narrated video ad (`leap-product-photos` -> `leap-video-ads`)

Prompt:

```text
Stage ./serum-bottle.png on a sunlit marble pedestal with leap-product-photos, then turn the winning shot into a 6-second 9:16 video ad with a warm voice reading: "Brighter mornings start with one drop." Save the final MP4 to ./out/ad.mp4.
```

Expected agent sequence:

1. Quote `leap/product-photo@1` (`scene: "luxury"`, `aspect_ratio: "9:16"`, `n: 1`), confirm the cost, and run.
2. Promote the output image via `keep_output` -> `file_...`.
3. Inspect `leap/product-ad@2` schema, quote the 6-second clip, and ask for explicit approval before generating video.
4. Run `leap/product-ad@2` with a fresh UUID `idempotency_key`, poll until `succeeded`, download `./out/ad.mp4`, and report exact cost and `studio_url`.

## 3. Voice-over + background music (`leap-voice-and-music`)

Prompt:

```text
Use leap-voice-and-music to record this script in Iris's voice and make a 30-second upbeat commercial acoustic track: "Meet the notebook built for deep work." Save both files in ./out/audio.
```

Expected agent sequence:

1. Inspect `leap/voice-over@1` and `sonilo/sonilo-music-1.1` schemas.
2. Quote both runs, show both costs, and ask for confirmation before spending credit.
3. After confirmation, run both with separate UUID `idempotency_key` values.
4. Download `./out/audio/voiceover.mp3` and `./out/audio/music.mp3` and report paths, exact cost, and `studio_url`.

## 4. Add sound effects to a silent video (`leap-voice-and-music`)

Prompt:

```text
Upload ./silent-pour.mp4 and add realistic coffee pouring and cafe ambience sound effects using Leap. Save the output to ./out/pour-with-audio.mp4.
```

Expected agent sequence:

1. Inspect `hkust/mmaudio-v2` schema.
2. Upload local `./silent-pour.mp4` through the 3-step REST upload flow (`POST /v1/uploads` -> `PUT upload_url` with exact `upload_headers` -> `POST /v1/uploads/:id/complete` with `{}`) -> `file_...`. (Local video cannot be sent via MCP `upload_file`, which accepts base64 for images only.)
3. Quote with exact clip duration, show the cost and confirm, generate, poll, and save `./out/pour-with-audio.mp4`.
