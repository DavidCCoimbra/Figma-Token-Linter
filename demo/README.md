# Sample file and launch images

## The sample file

`figma-sample` is a small Figma plugin that draws Tarnline, a made-up train ticket app: a cover, a design system page and four screens. Six colours on the "Review and pay" screen are wrong on purpose.

1. In the Figma desktop app, create a new design file. The plugin stops if the file already has something else in it.
2. Go to **Plugins > Development > Import plugin from manifest…** and choose `demo/figma-sample/manifest.json`.
3. Run **Plugins > Development > Tarnline sample file**.
4. Open the "Tickets app" page, open Token linter with nothing selected, and click **Check page**.

It finds six:

| Layer | Uses now | Kind |
|---|---|---|
| Change seats link | `green/600` | Base token |
| Card error | `red/600` | Base token |
| Pay button | `green/600` | Base token |
| Divider | `CFD9DC` | Raw colour |
| Order total | `10242B` | Raw colour |
| Refund notice | `FFF0C2` | Raw colour |

Run the sample plugin again to put the mistakes back.

## The launch images

`kit.html` draws every image and the clip from the captures in `frames`.

The captures are the Figma window at 1691 × 1138, in this order: Pay button selected, plugin open with nothing selected, after **Check page**, Pay button picked, after **Apply**, Pay button selected again. The account picture is covered.

To draw them again, with ffmpeg installed:

```bash
pnpm exec playwright test -c demo/playwright.config.ts
```

```bash
ffmpeg -y -framerate 30 -i demo/out/clip/%04d.jpg -vf "scale=1280:-2" -c:v libx264 -crf 18 -pix_fmt yuv420p -movflags +faststart -an docs/media/fix-a-token.mp4
```

```bash
ffmpeg -y -framerate 30 -i demo/out/clip/%04d.jpg -vf "fps=12,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle" docs/media/hero.gif
```

```bash
ffmpeg -y -i docs/media/icon.png -vf scale=128:128:flags=lanczos docs/media/icon-128.png
```
