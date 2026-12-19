# Jaden Chang's portfolio

## Local preview

Open `index.html` in a browser. No build, install, sign-in or internet connection is needed. Keep the folder together so the links, fonts, illustrations and PDF work.

For an HTTP preview, serve this folder as the document root. Check the **Home** link on the privacy page over HTTP, since it points to `/`.

## Replace the résumé

Replace `Jaden-Chang-Resume.pdf` next to `index.html`. Keep the filename and capitalization. The two homepage downloads and all three project headers point to that file. No HTML changes or rebuild are needed for a PDF swap. The on-page experience, skills and education are edited separately in `index.html`.

## Quick checks

- Open a project and switch between the two illustrated outcomes. With JavaScript off, both versions appear together.
- Use Tab to reach the skip link, navigation, project links and résumé download. Escape closes the mobile menu. Arrow keys change the selected scenario.
- The name and role are visible before the sky moves. Pause freezes the scene and replay restarts the opening. Changing the system motion preference switches to a still scene and hides both controls. With JavaScript disabled, the painting works on its own.
- Check both résumé links and the homepage print layout.
- Follow **Privacy policy** in the homepage footer. When served at the site root, it must open `/privacy.html`.
- Keep the visible sentence “Homelab Offsite Backup is a private tool.” on the homepage. Keep the policy page at its current path.

## Editing

- `index.html` contains the introduction, project cards, experience, skills and education.
- `simply-invest.html`, `homelab.html` and `fire-simulation.html` contain the project notes and example scenarios.
- `privacy.html` is the backup tool’s privacy page. The website itself has no backup or sign-in code.
- `styles.css` contains the shared typography and navigation. `portfolio.css` styles projects, work history, education, the footer and print. `site.js` handles navigation and the example switches.
- `sky.css` frames the hero. `sky.js` projects the orbits and draws the lights on a decorative canvas. If the artwork changes, update the reference dimensions and eclipse centre in both files.
- `assets` holds local artwork, the monogram, the SVG icon and fonts. The root `favicon.ico` uses the same icon. Font notices are in `assets/fonts/OFL.txt`.

The project examples are illustrative and use no live data. There are no analytics, remote fonts, forms or third-party scripts.
