# Token linter

A Figma plugin that finds colours using the wrong design token, or none, and fixes them on click.

## Install

You need the Figma desktop app and a seat that can edit design files.

1. Unzip `token-linter.zip` and keep the folder somewhere permanent. Figma loads the plugin from it each time.
2. In Figma, open any design file.
3. Go to **Plugins > Development > Import plugin from manifest…** and choose `manifest.json` in that folder.

The plugin is now under **Plugins > Development > Token linter**. Only you can see it. To update it, replace the files in the folder with the new ones.

## Use

Try it on a copy of your file first.

1. Select one or more layers, or nothing to check the whole page.
2. Open the plugin and click **Check selection** or **Check page**.
3. Click a finding. Figma selects the layer, and the plugin suggests role tokens with the same colour. If there are none, it says so.
4. Choose a suggestion and click **Apply**. Cmd+Z, or Ctrl+Z on Windows, takes it back.

The refresh button at the top right checks the same layers again. To check something else, open the menu at the top left and choose the page or your selection.

Nothing in your file changes until you click **Apply**. The plugin makes no network calls.

### What it reports

- **Base tokens:** the colour uses a token that names a colour, such as `green/600`, instead of one that says what it is for, such as `action/primary`.
- **Raw colours:** the colour uses no token.

A colour that comes from a colour style is listed too, unless the style uses a role token. The plugin names the style. **Apply** replaces it on that layer only, so to fix every layer that uses the style, change the style itself.

Tokens it can't tell apart are counted as **not classified** and never reported. Open that link, or the collections button at the top, to set a whole collection to **Base** or **Role**.

### What it doesn't do yet

- It suggests tokens from the file, and library tokens already used on the layers you check. It doesn't search the rest of a library.
- It skips gradients, images, shadows and other effects, hidden layers inside instances, and vectors with a different fill for each region.

## Report a problem

Tell the person who sent you the plugin what you clicked, what you expected and what happened. If Figma shows "Token linter ran into a problem", send a screenshot of the message.

## Development

This part is for working on the code, which is at https://github.com/DavidCCoimbra/Figma-Token-Linter.

You need Node 24 or later, and pnpm.

| Command | What it does |
|---|---|
| `pnpm install` | Installs the packages |
| `pnpm check` | Runs lint, types and all tests |
| `pnpm build` | Writes `dist/code.js` and `dist/ui.html` |
| `pnpm package` | Builds, then writes `dist/token-linter.zip` |

The browser tests need Chromium: `pnpm exec playwright install chromium`.

To run your own build in Figma, import `manifest.json` from this folder.
