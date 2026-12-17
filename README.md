# Delhi Arbitration Weekend 2027 — website

Static site, no build step. Brand colours, type and copy follow the DAW 2027 design system (01_design_system in the client files).

## Structure

    index.html, calendar.html, speakers.html, host.html,
    knowledge-hub.html, gallery.html, contact.html, register.html
                                Pages (served without .html, see vercel.json)
    css/                        style.css (base), pages.css (inner pages), v6.css (current design),
                                photo-hero.css, a11y.css, fonts.css
    js/                         main.js, pages.js, reveal.js, a11y.js, register.js, dselect.js
    fonts/                      League Spartan, Cormorant Garamond, Manrope (woff2, SIL OFL)
    images/logos/               DAW and DIAC logos
    images/og/                  Social sharing image
    images/banners/             Inner-page banner artwork (one SVG per page)
    images/icons/               Event detail icons
    images/illustrations/       Hero artwork: landmarks/, trees/, cloud and cypress
    images/people/              Speaker and committee photos; cutouts/ holds the transparent portraits
    images/gallery/             Event photos: 2024/, highlights/ (homepage collage),
                                moments/, archive/ (Gallery page)
    images/venue/               DIAC building and the DIAC photo carousel (venue/diac/)
    sitemap.xml, robots.txt     SEO
    vercel.json                 Clean URLs, redirects and cache headers

## Run locally

On macOS, double-click `start-preview.command` in Finder. You can also run
`./start-preview.command` from this directory in Terminal. The launcher uses
Python 3 (preview-server.py) to serve the project at http://127.0.0.1:8767/
with the same clean URLs as Vercel, so links like /gallery work locally.

Keep the server window open while reviewing. Refresh the same browser tab
after edits. Press Control-C in the server window to stop it.

## Hero

The first downward scroll starts one timed
sequence: the landmarks rise, then the title, description and buttons appear.
The seven landmarks rise while traveling on two repeating layers in opposite
directions, then continue looping. The opening arrow can also start the sequence. The final arrow continues to
event details. Users who prefer reduced motion receive a static layout.

Edit the monument position and width in index.html with the `--x`, `--y` and
`--w` properties. The corresponding `--mx`, `--my` and `--mw` properties
set the mobile composition. All positions are relative to the skyline.

## Logo

The header and footer use the original gold DAW logo (images/logos/daw-logo-gold.webp).

## Placeholders

Text in [square brackets] is awaiting the Committee's copy. Quotations tagged "Sample text" are not the speakers' own words.
The registration button points to #register until the form link is supplied.
