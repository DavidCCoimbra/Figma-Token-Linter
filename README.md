<img src="docs/media/icon-128.png" width="72" height="72" alt="Token linter icon">

# Token linter

**Find colours that use the wrong token, and fix them in a click.** A free plugin for Figma, for designers who work with base tokens and role tokens.

![Token linter open in Figma beside a ticket app, listing six findings, with action/primary suggested for the Pay button.](docs/media/cover.png)

[Download the plugin](https://github.com/DavidCCoimbra/Figma-Token-Linter/releases/latest) and [install it](#install) in Figma.

![In Figma, a Pay button's fill uses green/600. Token linter lists it with five other findings, and one click on Apply changes the fill to action/primary without changing the colour.](docs/media/hero.gif)

## Why

Here a token is a colour variable in Figma. A **base token** names a colour. A **role token** says what the colour is for.

A button filled with `green/600` looks the same as one filled with `action/primary`. Only the second one follows when you change what your primary action looks like. The first is easy to miss, because it does use a token.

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

Try it on a copy of your file first. If you have no file to try, [draw the sample file](demo/README.md), a small ticket app with mistakes in it.

1. Select one or more layers, or nothing to check the whole page.
2. Open the plugin and click **Check selection** or **Check page**.
3. Click a finding. Figma selects the layer, and the plugin suggests role tokens with the same colour.
4. Choose a suggestion and click **Apply**. Cmd+Z, or Ctrl+Z on Windows, takes it back.

The refresh button at the top right checks the same layers again. To check something else, open the menu at the top left and choose the page or your selection.

Nothing in your file changes until you click **Apply**. The plugin makes no network calls. When it needs tokens from a library, Figma loads them.

## What it finds

- **Base tokens:** the colour uses a token that names a colour, such as `green/600`, instead of one that says what it is for, such as `action/primary`.
- **Raw colours:** the colour uses no token.

A colour that comes from a colour style is checked the same way, and the plugin names the style. **Apply** replaces the style only on that layer, or on those words. To fix every layer that uses it, change the style itself.

## When your file has no match

### It searches your libraries

If no role token in the file has the colour, the plugin looks in the libraries added to it. This can take a few seconds the first time.

![A green badge has a raw colour that no token in the file has. The plugin shows "Searching libraries", then suggests a token from a library. One click on Apply uses it.](docs/media/search-libraries.gif)

### It says why, and offers the closest token

If the libraries have no match either, the plugin tells you why: no token has the colour, only a base token does, or the token that has it [isn't classified](#how-it-tells-base-from-role). When a role token is so close that you would hardly see the difference, it shows both colour values. Applying that one changes the colour slightly, so it is never chosen for you.

![A yellow notice uses FFEFC0. The plugin says no role token has this colour, and offers surface/notice, FFF0C2, as very close.](docs/media/close-colour.gif)

The plugin never creates or edits tokens. If one is missing, you decide whether to add it.

## How it tells base from role

A token that points to another token is a role token. A token that others point to, or whose name ends in a number of two to four digits, as in `green/600`, is a base token.

When neither is true, the token is counted as **not classified** and never reported. To sort those yourself, click the **Token collections** button at the top right, or **not classified** at the bottom, and set a whole collection to **Base** or **Role**.

![The colour of a price tag belongs to offer/highlight, which isn't classified. Setting its collection, Campaign, to Role turns the token into a suggestion, ready to apply.](docs/media/sort-tokens.gif)

## What it doesn't do yet

- It checks colours only. Spacing, type and corner radius are not checked.
- It fixes one finding at a time, and checks one page or selection at a time.
- It searches libraries only when the file has no role token with the same colour. A library must be added to the file, and you need access to it. Figma's own kits, such as Simple Design System, are searched only when a layer you check already uses one of their tokens.
- It never suggests a token whose colour is partly transparent.
- It skips gradients, images, shadows and other effects, hidden layers inside instances, and vectors with a different fill for each region.

## Help and contributing

If something goes wrong or a finding looks wrong, [open an issue](https://github.com/DavidCCoimbra/Figma-Token-Linter/issues/new/choose). To work on the code, read [CONTRIBUTING.md](CONTRIBUTING.md). To report a security problem, read [SECURITY.md](SECURITY.md).

## Licence

[MIT](LICENSE). The library clip shows a token from Figma's [Simple Design System](https://github.com/figma/sds).
