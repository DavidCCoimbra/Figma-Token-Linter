# Contributing

Bug reports and small fixes are welcome. For a new check or a change to how the plugin behaves, open an issue first so we can agree on it before you write code.

## Get the code

Only the maintainer can push to this repository, so work on your own copy:

1. [Fork the repository](https://github.com/DavidCCoimbra/Figma-Token-Linter/fork).
2. Clone your fork and create a branch in it.
3. Make the change, [check it](#check-it), and push the branch to your fork.
4. Open a pull request to `main` here. The same checks run on it, and the maintainer reviews and merges it.

## Run it

You need Node 24 or later, [pnpm](https://pnpm.io/installation), and the Figma desktop app.

```bash
pnpm install
pnpm build
```

In Figma, open a design file, go to **Plugins > Development > Import plugin from manifest…** and choose `manifest.json` in this folder. Then open **Plugins > Development > Token linter**. After a change, run `pnpm build` and open the plugin again.

[The sample file](demo/README.md) gives you a file with nine known mistakes to test on.

## Check it

The browser tests need Chromium. Install it once:

```bash
pnpm exec playwright install chromium
```

Then, before you open a pull request:

```bash
pnpm check
pnpm build
```

One test, "is checked in short chunks", measures time and can fail on a busy computer. Run it again on its own before you look for a bug: `pnpm accept 3`.

| Command | What it does |
|---|---|
| `pnpm check` | Runs lint, types and all tests |
| `pnpm build` | Writes `dist/code.js` and `dist/ui.html` |
| `pnpm package` | Builds, then writes `dist/token-linter.zip`. Needs the `zip` command |

## Where things are

| Folder | What it holds |
|---|---|
| `src/rule` | Decides which colours are mistakes and what to suggest. It never imports the Figma API, so its tests run without Figma |
| `src/host` | Reads and changes the Figma document |
| `src/plugin` | Connects the rule, the document and the panel |
| `src/panel` | The panel, in Vue |
| `tests/acceptance` | The agreed behaviour. Ask in an issue before changing one of these |

## Rules

- The plugin makes no network calls.
- Sample tokens and documents are made up. Don't add real company files, names or designs, in code or in screenshots.
- A change in behaviour comes with a test.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/).
