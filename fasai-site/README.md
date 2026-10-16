# Fasai Thai Massage website

Plain HTML, CSS and JavaScript. No build step.

- Open `index.html` in a browser to view it, or upload this whole folder to any web host.
- Pages: index, behandelingen, kaart, salon, cultuur, contact (.html)
- Legal pages: juridische-info, privacy, cookies (.html). Fill in the yellow [placeholders] before going live.
- `css/style.css` holds all styling.
- `js/data.js` holds the price list (edit prices here).
- `js/lotus.js` is the 3D lotus. Three.js r128 is in `js/three.min.js` (MIT licence), so nothing loads from a CDN.
- `css/fonts.css` holds the fonts (Hanken Grotesk, Marcellus, Noto Serif Thai, SIL Open Font License), embedded so no visitor data goes to Google Fonts.
- `js/app.js` handles language, menu, hours and page transitions.

Smooth page transitions need the site to be served over http(s). Opened straight from disk, the links simply load each page normally.
