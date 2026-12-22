# Token linter

**Find colours that use the wrong token, and fix them in a click.** A free plugin for Figma, for designers who work with base tokens and role tokens.

![In Figma, a Pay button's fill uses green/600. Token linter lists it with five other findings, and one click on Apply changes the fill to action/primary without changing the colour.](docs/media/hero.gif)

[Download the plugin](https://github.com/DavidCCoimbra/Figma-Token-Linter/releases/latest) and [install it](#install) in Figma.

## Why

Here a token is a colour variable in Figma. A **base token** names a colour. A **role token** says what the colour is for.

A button filled with `green/600` looks the same as one filled with `action/primary`. Only the second one follows when you change what your primary action looks like. The first counts as "using a token", so it is easy to miss.

![The same green button twice. Before, its fill is green/600. After, its fill is action/primary.](docs/media/before-after.png)

Token linter lists those colours, along with the ones that use no token, and suggests role tokens with the same colour.

## Install

You need the Figma desktop app and a seat that can edit design files.

1. Download `token-linter.zip` from the [latest release](https://github.com/DavidCCoimbra/Figma-Token-Linter/releases/latest).
2. Unzip it and keep the folder somewhere permanent. Figma loads the plugin from it each time.
3. In Figma, open any design file.
4. Go to **Plugins > Development > Import plugin from manifest…** and choose `manifest.json` in that folder.

The plugin is now under **Plugins > Development > Token linter**. Only you can see it. To update it, replace the files in the folder with the new ones.

## First check

Try it on a copy of your file first. If you have no file to try, [draw the sample file](demo/README.md), a small ticket app with six mistakes in it.

1. Select one or more layers, or nothing to check the whole page.
2. Open the plugin and click **Check selection** or **Check page**.
3. Click a finding. Figma selects the layer, and the plugin suggests role tokens with the same colour. If the file has none, it searches the libraries added to it, which can take a few seconds the first time. If they have none either, it says why. It may offer a role token with a very close colour, which changes the colour slightly, so it is never chosen for you.
4. Choose a suggestion and click **Apply**. Cmd+Z, or Ctrl+Z on Windows, takes it back.

The refresh button at the top right checks the same layers again. To check something else, open the menu at the top left and choose the page or your selection.

Nothing in your file changes until you click **Apply**. The plugin makes no network calls: Figma loads the library tokens.

## What it finds

- **Base tokens:** the colour uses a token that names a colour, such as `green/600`, instead of one that says what it is for, such as `action/primary`.
- **Raw colours:** the colour uses no token.

A colour that comes from a colour style is checked the same way, and the plugin names the style. **Apply** replaces the style only on that layer, or on those words. To fix every layer that uses it, change the style itself.

### How it tells base from role

A token that points to another token is a role token. A token that others point to, or whose name ends in a number such as `600`, is a base token.

When neither is true, the token is counted as **not classified** and never reported. To sort those yourself, click the **Token collections** button at the top right and set a whole collection to **Base** or **Role**.

## What it doesn't do yet

- It checks colours only. Spacing, type and corner radius are not checked.
- It fixes one finding at a time, and checks one page or selection at a time.
- It searches libraries only when the file has no role token with the same colour. A library must be added to the file, and you need access to it.
- It skips gradients, images, shadows and other effects, hidden layers inside instances, and vectors with a different fill for each region.

## Help and contributing

If something goes wrong or a finding looks wrong, [open an issue](https://github.com/DavidCCoimbra/Figma-Token-Linter/issues/new/choose). To work on the code, read [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, read [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE)
