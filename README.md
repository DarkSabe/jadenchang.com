# Jaden Chang's portfolio

## Local preview

Open `index.html` in a browser for the file preview. No build, install, sign-in or internet connection is needed. Keep the folder together so the links, fonts, illustrations and PDF work.

For the 3D wings, serve this folder at the root of an HTTP or HTTPS server. The renderer runs in a local worker and needs WebGL 2 and OffscreenCanvas. The file preview uses the original picture, reflections and scroll transitions. The **Home** link on the policy page points to `/`.

## Replace the résumé

Replace `Jaden-Chang-Resume.pdf` next to `index.html`. Keep the filename and capitalization. The two homepage downloads and all three project headers point to that file. No HTML changes or rebuild are needed for a PDF swap. The on-page experience, skills and education are edited separately in `index.html`.

## Quick checks

- Open a project and switch between the two illustrated outcomes. With JavaScript off, both versions appear together.
- Use Tab to reach the skip link, navigation, project links and résumé download. Escape closes the mobile menu. Arrow keys change the selected scenario.
- Move the pointer over the wings, scroll to Projects, then reverse direction. On a wide screen the butterfly banks down to the centre of the opening filaments. On a phone it lifts out above the text.
- **Pause motion** switches to the still composition. **Resume motion** brings back the effects. **Replay** returns to the top and starts the wingbeat again. After the opening, motion only responds to interaction or layout changes.
- Turn on reduced motion before loading the page and again while it is open. The controls disappear, the image stays still and navigation jumps directly to the selected section. With JavaScript off, the menu stays expanded and all the content remains available.
- Check both résumé links and the homepage print layout.
- Follow **Privacy policy** in the homepage footer. When served at the site root, it must open `/privacy.html`.
- Keep the visible sentence “Homelab Offsite Backup is a private tool.” on the homepage. Keep the policy page at its current path.

## Editing

- `index.html` contains the introduction, project cards, experience, skills and education.
- `simply-invest.html`, `homelab.html` and `fire-simulation.html` contain the project notes and example scenarios.
- `privacy.html` is the backup tool’s privacy page. The website itself has no backup or sign-in code.
- `styles.css` contains the shared typography and navigation. `portfolio.css` styles projects, work history, education, the footer and print. `site.js` handles navigation and the example switches.
- `sky.css` positions the artwork and the motion controls. `sky.js` handles pointer and scroll input, lighting, the three section dividers and the motion preferences. It sends only the latest pose to the renderer.
- `wings.js` builds the wing and body meshes in a worker. Their seams and projection match the 1402 × 1122 composition of `morpho.webp`. Keep the same crop on `morpho-small.webp`. A different pose needs new hinge coordinates. Both versions reuse the page image as the texture.
- `assets` holds local artwork, the monogram, the SVG icon and fonts. The root `favicon.ico` uses the same icon. Font notices are in `assets/fonts/OFL.txt`.

The project examples are illustrative and use no live data. There are no analytics, remote fonts, forms or third-party scripts.
