# Holiness Plumbing Website

Source code for the Holiness Plumbing & Construction website.

## Structure

- `index.html` — homepage
- `services.html` — services page
- `gallery.html` — project gallery
- `style.css`, `services.css`, `gallery.css` — page styles
- `lively.css`, `lively.js` — redesign layer: hero slideshow, scroll-reveal
  animations, hover transitions and the floating WhatsApp button
- `script.js` — shared interactions
- `assets/images/` — real Holiness project photos (bathroom, plumbing,
  drainage, biodigester, commercial), compressed for the web
- `assets/video/` — existing website video assets
- `robots.txt`, `sitemap.xml` — search engine files
- `.htaccess` — canonical host and homepage redirects for Apache hosting

## Images

Real project photographs from the business are included in
`assets/images/` (compressed to keep the repository light). The former
"Bathroom Inspiration" section has been removed — inspiration images that
do not belong to the business are no longer published. Uncompressed
originals are kept locally under `backups/` (gitignored).

## Local preview

Serve this directory with any static HTTP server and open `index.html`.
The site uses plain HTML, CSS and vanilla JavaScript; no build step is
required. (Serving over HTTP is recommended so relative image paths and
the WhatsApp float behave as in production.)

## Deployment note

Pushing to this repository does not deploy the live website. Production
deployment must be performed separately after review and client approval.

## Website AI assistant

The website includes the **Holiness Plumbing & Construction AI Assistant**.
The static widget is in `holiness-chat.js` and `holiness-chat.css`; the
server-side AI endpoint is a Supabase Edge Function in
`supabase/functions/holiness-chat/index.ts`.

### Supabase configuration

The function uses an OpenAI-compatible Chat Completions endpoint. Configure
these values in **Supabase Dashboard → Edge Functions → Secrets**:

- `AI_API_KEY` — private provider API key (never put this in website files).
- `AI_API_URL` — optional full chat-completions URL. Defaults to
  `https://api.openai.com/v1/chat/completions`.
- `AI_MODEL` — optional model name. Defaults to `gpt-4o-mini`.

For another OpenAI-compatible provider, set both `AI_API_URL` and
`AI_MODEL` to that provider's documented values. The website contains no
provider key. Supabase project reference: `qiaeyvqnychdqkpuweoi`.

The function requires the database rate-limit migration
`consume_holiness_chat_limit`. It accepts requests only from the production
site origins and the configured local preview origins, applies an eight
requests-per-minute per-network-identifier limit, and does not store chat
transcripts. The identifier is SHA-256 hashed and stale rate-limit rows are
removed after 48 hours.

### Privacy and safety

The assistant answers only from the verified business facts in its system
instructions. It must not invent prices, availability, opening hours,
qualifications, warranties or guarantees. Visitors are directed to the
official WhatsApp number for quotations. The privacy policy explains that
messages are sent to the configured AI provider and are not stored as website
chat transcripts.
