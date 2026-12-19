# Jaden Chang's portfolio

## Local preview

Open `index.html` in a browser. No build, install, sign-in or internet connection is needed. Keep the folder together so the links, fonts, illustrations and PDF work.

For a local HTTP preview, use this folder as the document root. The review package includes `preview.cjs` next to the site folder. With Node.js installed, run the following from the review package, open the local address it prints, then stop it with Ctrl+C.

```sh
node preview.cjs
```

## Quick checks

- Open a project and switch between the two illustrated outcomes. With JavaScript off, both versions appear together.
- Use Tab to reach the skip link, navigation, project links and résumé download. Escape closes the mobile menu. Arrow keys change the selected scenario.
- The pause control stops the stars. The page respects reduced motion and hides the control when motion is already off.
- Use either résumé link to download the one-page PDF. The homepage also has a print layout.
- Follow **Privacy policy** in the homepage footer. When served at the site root, it must open `/privacy.html`.
- Keep the visible sentence “Homelab Offsite Backup is a private tool.” on the homepage. Keep the policy page at its current path.

## Editing

- `index.html` contains the introduction, project cards, experience, skills and education.
- `simply-invest.html`, `homelab.html` and `fire-simulation.html` contain the project notes and example scenarios.
- `privacy.html` is the backup tool’s privacy page. The website itself has no backup or sign-in code.
- `Jaden-Chang-Resume.pdf` is a separate, tagged PDF. Keep its content in sync with the homepage.
- `styles.css` covers layout, motion, keyboard focus and printing. `site.js` enhances navigation, examples and motion.
- `assets` holds the local artwork, monogram, icon and fonts. Font notices are in `assets/fonts/OFL.txt`.

The project examples are illustrative and use no live data. There are no analytics, remote fonts, forms or third-party scripts.
