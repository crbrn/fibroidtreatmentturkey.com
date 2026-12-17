# Fibroid Treatment Turkey

A bilingual patient guide for [fibroidtreatmentturkey.com](https://www.fibroidtreatmentturkey.com/). English is served at `/` and German at `/de/`. Each language uses a single static HTML page with shared assets.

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

## Optional reCAPTCHA Enterprise verification

The existing v3 deployment uses SiteVerify. To switch to [CreateAssessment](https://docs.cloud.google.com/recaptcha/docs/using-features#migrate-backend), enable the reCAPTCHA Enterprise API for the project that owns the score-based site key. Set both variables in Vercel and redeploy.

- `RECAPTCHA_PROJECT_ID` is the Google Cloud project ID.
- `RECAPTCHA_API_KEY` is a server-side Secret restricted to the reCAPTCHA Enterprise API.

The browser and server select Enterprise together. Incomplete Enterprise configuration stops submission. An unsuccessful assessment never retries via SiteVerify. The v3 secret is only needed for SiteVerify. The form accepts reCAPTCHA results for the apex domain, www and fibroidtreatmentturkeycom.vercel.app.

## Analytics and sharing

The shared script loads GTM-PJFNLN3R only after the visitor allows analytics. Video consent is separate. Do not collect form contents through Tag Manager. Social previews use the image on the canonical www domain.

## Search and AI crawlers

The apex domain redirects to https://www.fibroidtreatmentturkey.com/. Keep canonical URLs, language alternates, structured data, social images, sitemap.xml and llms.txt on that host. The single wildcard group in robots.txt allows all crawlers, including those used for AI search and training. The llms.txt file is a guide to the public sections, not an access control mechanism.

When replacing videos, update the VideoObject metadata in both HTML files to match the visible cards, including the thumbnails, upload dates and durations.
