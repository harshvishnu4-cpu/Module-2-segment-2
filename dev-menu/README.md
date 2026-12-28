# Testing menu (dev only)

A hamburger menu in the top-left corner for jumping to any page while testing. It is not part of the learner's build and must be removed before release, because it shows screen IDs.

## Files

| File | What it is |
|---|---|
| `dev-menu.js` | Builds the menu and drives the app (`window.__watchOut`). Loads `dev-menu.css` itself. |
| `dev-menu.css` | Its styles. Every class starts with `devmenu`. |
| `check.mjs` | Browser check for the menu: `node dev-menu/check.mjs` |

The only thing outside this folder is one line at the end of `index.html`, marked `DEV MENU`.

## Use

- Click the button (it shows the page you are on), then pick a page. The current page is highlighted.
- The menu closes when you pick a page, click outside it, press Escape, or press the button again.
- The first jump reloads with `?debug=1`, which unlocks every page. After that, jumps happen in place and a browser refresh stays on the page you are testing.
- `?devmenu=0` hides the menu. Automated test runs do not get it unless the address has `?devmenu=1`.

## Remove

1. Delete this folder.
2. Delete the line marked `DEV MENU` in `index.html`.
3. Delete the "Testing menu" section and release blocker 5 in the main `README.md`, and the "Testing menu" section in `QA.md`.

`npm run validate` prints a reminder while the menu is present, and fails if step 1 was done without step 2.
