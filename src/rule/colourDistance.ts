type Lab = readonly [lightness: number, greenRed: number, blueYellow: number]

function toLinear(channel: number) {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
}

function toLabStep(ratio: number) {
  return ratio > 216 / 24389 ? Math.cbrt(ratio) : (ratio * (24389 / 27) + 16) / 116
}

function toLab(hex: string): Lab {
  const channel = (start: number) => toLinear(Number.parseInt(hex.slice(start, start + 2), 16) / 255)
  const [red, green, blue] = [channel(0), channel(2), channel(4)]
  const x = toLabStep((0.4124564 * red + 0.3575761 * green + 0.1804375 * blue) / 0.95047)
  const y = toLabStep(0.2126729 * red + 0.7151522 * green + 0.072175 * blue)
  const z = toLabStep((0.0193339 * red + 0.119192 * green + 0.9503041 * blue) / 1.08883)
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)]
}

export function colourDistance(hex: string, otherHex: string): number {
  const [lightness, greenRed, blueYellow] = toLab(hex)
  const [otherLightness, otherGreenRed, otherBlueYellow] = toLab(otherHex)
  return Math.hypot(lightness - otherLightness, greenRed - otherGreenRed, blueYellow - otherBlueYellow)
}
