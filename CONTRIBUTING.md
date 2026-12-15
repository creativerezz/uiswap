# Contributing to UISwap

Install Node.js 22+ and Google Chrome. Run `npm ci`, then `npm start` to open the local app. Run `npm test` before submitting a change.

## Project layout

- `src/capture.js` launches Chrome and measures styles.
- `src/library.js` reads the archived examples.
- `src/server.js` serves the loopback app and handles captures.
- `src/cli.js` writes a single export to stdout.
- `web/formats.js` contains shared export and comparison logic.
- `web/` contains the browser interface with no build step.
- `test/` covers the parser, formats, HTTP boundary and browser workflow.

For changes to extraction, include a small local HTML fixture with known CSS. Keep the tests independent of external sites. For interface changes, review desktop and mobile widths. Running `SNAPSHOTS=1 npm test` on macOS or Linux writes test screenshots under `.tmp/`.

Keep archived specifications attributed and separate from fresh captures. Include only examples you have permission to share. Exclude private URLs, credentials and personal screenshots from commits and reports.

Submit changes under the [MIT license](LICENSE).
