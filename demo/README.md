# Sample file and launch images

## The sample file

`figma-sample` is a small plugin that draws Tarnline, a made-up train ticket app: a cover, a design system page and five screens. Six colours on the "Review and pay" screen and three on the "Lakes weekend" screen are wrong on purpose.

[Install Token linter](../README.md#install) first. Then:

1. Download this repository: on its [GitHub page](https://github.com/DavidCCoimbra/Figma-Token-Linter), click **Code > Download ZIP**, then unzip it.
2. In the Figma desktop app, create a new design file. The plugin stops if the file already has layers, pages, variables or text styles.
3. Go to **Plugins > Development > Import plugin from manifest…** and choose `demo/figma-sample/manifest.json` in the unzipped folder.
4. Run **Plugins > Development > Tarnline sample file**.
5. Open the "Tickets app" page, open Token linter with nothing selected, and click **Check page**.

It finds six:

| Layer | Uses now | Kind |
|---|---|---|
| Change seats link | `green/600` | Base token |
| Card error | `red/600` | Base token |
| Pay button | `green/600` | Base token |
| Divider | `CFD9DC` | Raw colour |
| Order total | `10242B` | Raw colour |
| Refund notice | `FFF0C2` | Raw colour |

The "Offers" page, which holds the "Lakes weekend" screen, has three more, all raw colours that no role token in the file has:

| Layer | Uses now | What the plugin says |
|---|---|---|
| Price tag | `5B4BB7` | `offer/highlight` has it, but isn't classified. Set the Campaign collection to **Role** and it is suggested |
| Seats badge | `14AE5C` | No role token has it, unless a library does. See below |
| Deadline notice | `FFEFC0` | `surface/notice` is very close |

To see a library match for the seats badge, add Figma's Simple Design System to the file: open **Assets > Libraries**, add it, and drag one of its tags into the badge. The kit has a token with that green. The tag has to be inside the badge because the plugin searches Figma's own kits only when a layer you check uses one of their tokens.

To put the mistakes back, run the sample plugin again. It redraws the file, and deletes every page, layer, variable and text style that was in it.

## The launch images

`kit.html` draws every image and clip from the captures in `frames`. Its `clips` object lists the captures, camera moves and captions of each clip.

The captures are the Figma window at 1691 × 1138, dark for the clips. `dark-0` to `dark-5` make the main clip, in this order: Pay button selected, plugin open with nothing selected, after **Check page**, Pay button picked, after **Apply**, Pay button selected again. The light one is for the cover and the social preview. `library-*`, `close-*` and `sort-*` make the other three clips, each with one layer of the "Offers" page selected: the seats badge with a "Sale" tag in it, the deadline notice and the price tag. The account picture and connection status are covered.

To draw them again you need ffmpeg, and the packages and Chromium from [CONTRIBUTING.md](../CONTRIBUTING.md). Run these from the top folder of the repository:

```bash
pnpm exec playwright test -c demo/playwright.config.ts
```

```bash
for clip in fix-a-token search-libraries close-colour sort-tokens; do
  gif=$clip
  [ "$clip" = fix-a-token ] && gif=hero
  ffmpeg -v error -y -framerate 30 -i "demo/out/$clip/%04d.jpg" -vf "scale=1280:-2" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an "docs/media/$clip.mp4"
  ffmpeg -v error -y -framerate 30 -i "demo/out/$clip/%04d.jpg" -vf "fps=10,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" "docs/media/$gif.gif"
done
```

```bash
ffmpeg -y -i docs/media/icon.png -vf scale=128:128:flags=lanczos docs/media/icon-128.png
```
