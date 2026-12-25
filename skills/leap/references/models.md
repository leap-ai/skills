# Leap Model and Preset Reference

Catalog models and prices update regularly. Always inspect live `pricing` and `input_schema` from `get_model` (MCP) or `GET https://api.tryleap.ai/v1/public/models/<id>` (REST) before submitting a run. Prefer `status: "stable"` entries in production workloads.

## General media models

| Job | Model ID | Price unit | Notes |
| --- | --- | --- | --- |
| Image, flagship quality and edits | `google/nano-banana-3` | per image | Sharp output, supports `images` + `prompt` up to 4K |
| Image, fast flagship | `black-forest-labs/flux-3.1-image` | per image | Fast flagship FLUX 3.1 (`$0.06` at 1K, supports `images`) |
| Image, ultra-fast drafts | `black-forest-labs/flux-3.1-fast` | per image | Low-cost fast drafts (`$0.05`) |
| Image with text or posters | `openai/gpt-image-2.5-sunburst` | per image | Strong lettering and editorial artwork |
| Video, flagship motion and physics | `kling/kling-4.0` | per second | `duration` `5`, `10`, `15`; up to `4k`; `first_frame` and `last_frame` |
| Video, flagship cinematic with audio | `alibaba/happy-wan-prime` | per second | `duration` `5`, `10`, `15`; `audio`; `first_frame` and `last_frame` |
| Video, long 5-20s flagship clips | `black-forest-labs/flux-3-max-video` | per second | `duration` `5` to `20`; up to `4K`; `audio` supported |
| Video with synced sound (lower cost) | `google/veo-3.1-fast` | per second | `duration` `4`, `6`, or `8`; `audio` supported |
| Voice-over preset | `leap/voice-over@1` | per character | Simple voice narration preset |
| Expressive speech (flagship) | `elevenlabs/eleven-v4` | per character | 21 voices; lower-cost `elevenlabs/eleven-v4-turbo` available |
| Multilingual speech | `minimax/speech-2.8-hd` | per character | Studio quality across 30+ languages |
| Music from prompt or image | `google/lyria-3.5` | per output | Instrumental and prompt-driven music |
| Full songs with vocals | `minimax/music-3` | per second | Songs up to 5 minutes with lyrics or instrumental |
| Commercial music | `sonilo/sonilo-music-1.1` | per second | Commercial-use music at chosen duration |
| Sound effects (flagship) | `elevenlabs/sound-effects-v3` | per second | High-detail SFX (`sonilo/sonilo-sfx-1.1` also available) |
| Soundtrack for a silent video | `hkust/mmaudio-v2` | per second | Adds timed sound effects and ambience to video |
| Text to 3D GLB (flagship) | `meshy/meshy-7.5-text` | per output | Downloadable 3D mesh (`meshy/meshy-7.5` for image-to-3D) |
| High-detail 3D GLB (flagship) | `tencent/hunyuan3d-3.6-text` | per output | High-geometry 3D mesh (`tencent/hunyuan3d-3.6` for image-to-3D) |
| Transcription with speakers | `elevenlabs/scribe-v2` | per minute | Word timings and speaker labels |
| Low-cost transcription | `openai/whisper-large-v3` | per minute | 99 languages, segment timings |

## High-demand presets (`leap/*`)

| Category | Preset ID | Status | What it makes |
| --- | --- | --- | --- |
| Product photos | `leap/product-photo@1` | stable | Product in a styled store or ad scene |
| Product photos | `leap/packshot@1` | preview | Studio packshots across 12 looks, keeping label text intact |
| Product photos | `leap/product-scenes@1` | preview | Product placed in lifestyle and ad scenes |
| Product photos | `leap/ugc-creator-photo@2` | preview | Creator holding or using your product |
| Product photos | `leap/ad-pack@1` | preview | Paid social static ads across 12 hook angles |
| Video ads | `leap/product-ad@2` | stable | Product clip from one photo with voice-over and soft music |
| Video ads | `leap/product-video@3` | preview | Product clip with 12 studio camera moves |
| Video ads | `leap/ugc-video@4` | preview | Presenter holds product and reads your line to camera |
| Video ads | `leap/faceless@1` | preview | 30s or 60s narrated clip with captions |
| Voice and music | `leap/voice-over@1` | stable | Clean spoken narration from a script |
| Voice and music | `leap/music-video@1` | preview | Full music video from an uploaded audio file and story |
