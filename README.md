# Fibroid Treatment Turkey

A bilingual patient guide for [fibroidtreatmentturkey.com](https://fibroidtreatmentturkey.com/). English is served at `/` and German at `/de/`. Each language uses a single static HTML page with shared assets.

## Local preview

Run `python3 -m http.server 8764 --bind 127.0.0.1` from this directory and open [the preview](http://127.0.0.1:8764/). On localhost the consultation form validates entries without sending email.

## Deployment

Vercel serves the HTML directly and runs `api/forms.js` as a server function. Configure these environment variables in the Vercel project before enabling form delivery.

| Variable | Purpose |
| --- | --- |
| `RECAPTCHA_SITE_KEY` | Public reCAPTCHA v3 key for the site domain |
| `RECAPTCHA_SECRET_KEY` | Server-side verification |
| `GOOGLE_APPS_SCRIPT_URL` | Google Apps Script web app URL ending in `/exec` |
| `GOOGLE_APPS_SCRIPT_SHARED_SECRET` | Server-to-server authentication |
| `FORM_TO_EMAIL` | Clinic recipient addresses |

Keep values out of the repository. Authorize the production domain in reCAPTCHA. The form returns an unavailable status if the configuration is incomplete.
