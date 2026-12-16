# Ben Brabon portfolio site

Plain HTML, CSS and JavaScript. No build step. Upload this whole folder to Hostinger's `public_html`.

Preview: double-click `index.html`, or run `python3 -m http.server 8000` in this folder and open http://localhost:8000.

## Pages
- `index.html`: intro, work, about, experience, contact
- `design.html`, `photography.html`, `videography.html`

## Images
Web-ready copies live in `images/`. Each image has a large version (`name.jpg`, 2000px) and a small one (`name-sm.jpg`, 900px). Originals stay in the project's top-level `images/` folder.

## Videos
Each video card in `videography.html` has a `data-video` (the Vimeo player link) and `data-vimeo-thumb` (the Vimeo page link, used to load the thumbnail automatically). Send new Vimeo links and they'll be added.
