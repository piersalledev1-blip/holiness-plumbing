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
