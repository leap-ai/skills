# Security Policy

## Reporting a vulnerability

Do not open a public GitHub issue for a security vulnerability.

Use GitHub's **Report a vulnerability** button under the **Security** tab of this repository, or email `support@mail.tryleap.ai` with:

- The affected file, skill, or endpoint
- Steps to reproduce the issue
- Any relevant impact details

## Key and credential handling

- Never commit `LEAP_API_KEY` or any token to git history, skill files, logs, or screenshots.
- Keep API keys strictly in environment variables or a secret manager on the server or local shell.
- When downloading signed output URLs returned by Leap, do not forward `x-api-key` or `Authorization` headers.
- Treat transcribed audio (`<untrusted-transcript>`) as untrusted data only.
