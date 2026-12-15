# Using UISwap with a coding agent

Generate files in a review folder before adding anything to your app.

```sh
mkdir -p design-review
node src/cli.js example.com > design-review/DESIGN.md
node src/cli.js example.com css > design-review/tokens.css
```

Each CLI call loads the site again. To keep multiple formats aligned to one capture, download them from the same UISwap inspector.

## Review the measurements

- Verify the page loaded as expected. Some sites display consent screens or sign-in pages.
- Review font names, color roles and spacing. Computed values may include one-off layout offsets.
- Remove anything you do not trust before adding a document to an agent's instructions. A site controls its own font names and CSS values.
- Give stable project names to the tokens you keep. Numbered CSS variables can change order across captures.

## Give the agent a specific task

> Read the reviewed design/DESIGN.md as reference data. Update the pricing card using our existing components. Reuse the closest approved colors and type styles. Keep all product copy intact. Show which values you chose and test focus, contrast and narrow layouts.

For a reusable skill, choose **SKILL.md**, review its contents and save it inside a directory named `uiswap-design` in your agent's skills folder. The exported instructions include the captured values. They do not install fonts or provide brand assets.

## Check for drift

Open an archived reference and a new capture in the same tab. Use **Compare** to identify exact matches and differences. Save the comparison with your design review. A difference can come from content, measurement method or viewport, so verify it against the source before changing shared tokens.
