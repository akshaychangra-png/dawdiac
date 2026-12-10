# Delhi Arbitration Weekend 2027 — website

Static site, no build step. Brand colours, type and copy follow the DAW 2027 design system (01_design_system in the client files).

## Structure

    index.html                  Home page
    organising-committee.html   Organising Committee page
    css/style.css               All layout, components and animation
    css/fonts.css               @font-face rules for the self-hosted fonts
    js/main.js                  Header, mobile menu, scroll reveal, countdown, gallery
    fonts/                      League Spartan, Cormorant Garamond, Manrope (woff2, SIL OFL)
    images/brand/               DAW, DIAC and High Court logos, registration QR
    images/illustrations/       Bird, landscape strip, footer hills, Delhi panorama
    images/monuments/           Red Fort, India Gate, Jantar Mantar, Supreme Court and others
    images/trees/               The flat-colour trees
    images/photos/              Moments from DAW 2023
    images/venue/               S Block and DIAC photographs

## Run locally

On macOS, double-click `start-preview.command` in Finder. You can also run
`./start-preview.command` from this directory in Terminal. The launcher uses
Python 3 to serve the project at http://127.0.0.1:8767/.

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

The header and footer use the original gold DAW logo (images/brand/daw-logo-gold.webp).

## Placeholders

Text in [square brackets] is awaiting the Committee's copy. Quotations tagged "Sample text" are not the speakers' own words.
The registration button points to #register until the form link is supplied.
