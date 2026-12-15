<img src="web/mark.svg" alt="" width="54">

# UISwap

Inspect the design tokens of a rendered website in local Chrome. Compare two palettes, check which type sizes and spacing values they share, and take the results into a project as Markdown, CSS, or JSON.

![UISwap showing the URL input and library of design systems](screenshots/uiswap.png)

## Run locally

Install Node.js 22 or newer and Google Chrome. Then run the following commands.

```sh
git clone https://github.com/creativerezz/uiswap.git
cd uiswap
npm ci
npm start
```

Open [127.0.0.1:4317](http://127.0.0.1:4317). Set `PORT` to choose a different port. No API key or model subscription is required.

1. Enter a trusted website URL or open one of the [eight archived examples](examples).
2. Click a swatch to copy its hex value. Search the library by name, domain, font, or hex.
3. Open **Compare** and pick a second design. Blue labels mark shared values. Download `comparison.md` to keep the differences.
4. Select a file tab to preview, copy, or download it. Live captures stay in the current tab until refresh.

## Terminal

Run the CLI from the checkout. The default format is `design`. Use a new destination file to avoid overwriting existing work.

```sh
node src/cli.js stripe.com > DESIGN.md
node src/cli.js stripe.com skill > SKILL.md
node src/cli.js stripe.com css > tokens.css
node src/cli.js stripe.com json > tokens.json
```

| Output | Contents |
| --- | --- |
| DESIGN.md | Observed colors and roles, typography, spacing and corner radii |
| SKILL.md | A Markdown skill with implementation guidance and token tables |
| tokens.css | CSS custom properties grouped by color, type style, space and radius |
| tokens.json | Structured values with capture metadata and color and type frequency counts |

The CLI sends file contents to stdout and errors to stderr. A failed capture exits with a nonzero status. See [AI workflows](docs/ai-workflows.md) and [FAQ](docs/faq.md).

## What gets measured

UISwap opens a fresh Chrome session at 1440 × 912. It samples computed styles from up to 5,000 elements in the main document, including elements below the fold. It ranks values by frequency and keeps up to 24 colors, 16 type combinations, 16 spacing values and 16 radii.

Treat captures as observations from one page at one size. CSS gradients, image pixels, shadow DOM, embedded frames, other breakpoints and interactive states can change the result. Review inferred roles and fonts before using them in production.

Use trusted sites you have permission to inspect. Chrome loads the requested page and its resources over your network. The local app serves preview screenshots to your tab. Keep the server on loopback and avoid exposing it through tunnels or shared hosting. Review any exports before sharing them.

## Development

`npm test` runs Node tests and a headless Chrome integration test against a local fixture. See [Contributing](CONTRIBUTING.md) for the source layout.

## Credits

UISwap is a fork by [Reza Jafar](https://github.com/creativerezz) of [DesignMD by Aditya Raj](https://github.com/byadityaraj/designmd). The archived design documents and thumbnails come from the public upstream repository. UISwap provides an independent local inspector, web app, CLI and exporters. It uses no private DesignMD code, prompts or hosted extraction service.

[MIT license](LICENSE). Brand names, site imagery and marks belong to their respective owners.
