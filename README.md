# Sithu Baby Corner – Cloudflare Pages

This project contains the existing Sithu Baby Corner shop UI adapted to call a Cloudflare Pages Function instead of `google.script.run`.

## Cloudflare Pages settings
- Framework preset: None
- Build command: leave blank
- Build output directory: `/` (or `.` if the dashboard requires it)
- Production branch: `main`

## Required environment variables
Set these in Cloudflare Pages → Settings → Variables and Secrets → Production:

- `APPS_SCRIPT_URL` (plain text): the existing Apps Script Web App `/exec` URL.
- `SBC_API_SECRET` (Secret): the exact value already stored in Apps Script Script Properties as `SBC_API_SECRET`.

Never put `SBC_API_SECRET` in `index.html`, GitHub, or any public file. Add it only as a Cloudflare secret.

After setting variables, trigger a new deployment. Test the site before sharing it with customers.
Cloudflare environment configuration updated.
Cloudflare API URL corrected.
