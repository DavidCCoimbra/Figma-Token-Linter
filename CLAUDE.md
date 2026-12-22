# Token linter

Figma plugin that finds colours using the wrong design token, or none, and fixes them on click.

- Checks: `pnpm check`, then `pnpm build`.
- Rule logic in `src/rule` never imports the Figma API, so it is tested without Figma.
- The plugin makes no network calls.
- Sample tokens and documents are made up. No company code, files, names or designs.
