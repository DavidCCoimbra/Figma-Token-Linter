# Listing

**Name:** Token linter

**Tagline:** Find colours that use the wrong token

**Short description:** Find colours that use the wrong token, or none, and fix them in a click. A free plugin for Figma.

**Long description:**

A button filled with green/600 looks the same as one filled with action/primary, but only the second follows when your primary action changes. Token linter finds colours that use a base token where a role token belongs, and colours that use no token. It suggests role tokens with the same colour, or says why there are none, and applies the one you pick.

**Full description:**

A button filled with green/600 looks the same as one filled with action/primary. Only the second one follows when you change what your primary action looks like. The first is easy to miss, because it does use a token.

Token linter checks your selection or the whole page and lists:

- Base tokens: colours tied to a token that names a colour, such as green/600, instead of one that says what it is for.
- Raw colours: colours tied to no token.

Click a finding and Figma selects the layer. Pick one of the suggested role tokens, which have the same colour, and click Apply. Undo takes it back.

If the file has no role token with the colour, the plugin searches the libraries added to it. If they have none either, it says why. It may offer one with a very close colour. Applying that one changes the colour slightly, so the plugin shows both colour values and never picks it for you.

It works with variables, and with colour styles made from them. You can mark a whole collection as base or role when the plugin can't tell.

It checks colours only, one page or selection at a time. It skips gradients, images and effects.

It makes no network calls, and nothing changes until you click Apply. Free and open source.

**Tags:** design tokens, variables, linter, design system, colour

**GitHub description:** Plugin for Figma that finds colours using the wrong design token, or none, and fixes them in a click.

**GitHub topics:** figma, figma-plugin, design-tokens, design-systems, figma-variables, linter

**Images:** `media/icon.png`, `media/icon-128.png`, `media/cover.png`, `media/before-after.png`, `media/fix-a-token.mp4`, `media/search-libraries.mp4`, `media/close-colour.mp4`, `media/sort-tokens.mp4`, `media/social-preview.png` (GitHub only)
