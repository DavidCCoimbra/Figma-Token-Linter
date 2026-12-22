# Sample file and launch images

## The sample file

`figma-sample` is a small plugin that draws Tarnline, a made-up train ticket app: a cover, a design system page and four screens. Six colours on the "Review and pay" screen are wrong on purpose.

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

To put the mistakes back, run the sample plugin again. It redraws the whole file and deletes anything you added to it.

## The launch images

`kit.html` draws every image and the clip from the captures in `frames`.

The captures are the Figma window at 1691 × 1138. The six dark ones make the clip, in this order: Pay button selected, plugin open with nothing selected, after **Check page**, Pay button picked, after **Apply**, Pay button selected again. The light one is for the cover and the social preview. The account picture and connection status are covered.

To draw them again you need ffmpeg, and the packages and Chromium from [CONTRIBUTING.md](../CONTRIBUTING.md):

```bash
pnpm exec playwright test -c demo/playwright.config.ts
```

```bash
ffmpeg -y -framerate 30 -i demo/out/clip/%04d.jpg -vf "scale=1280:-2" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an docs/media/fix-a-token.mp4
```

```bash
ffmpeg -y -framerate 30 -i demo/out/clip/%04d.jpg -vf "fps=10,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" docs/media/hero.gif
```

```bash
ffmpeg -y -i docs/media/icon.png -vf scale=128:128:flags=lanczos docs/media/icon-128.png
```
