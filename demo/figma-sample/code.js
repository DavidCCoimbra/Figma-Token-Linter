const PALETTE = {
  'white': 'FFFFFF',
  'slate/50': 'F2F6F7',
  'slate/100': 'E4EBED',
  'slate/200': 'CFD9DC',
  'slate/500': '586A72',
  'slate/900': '10242B',
  'green/100': 'D3ECE2',
  'green/300': '86C2AA',
  'green/600': '0F7A5F',
  'green/800': '0B4A3C',
  'green/900': '07302A',
  'blue/100': 'D6E9F3',
  'blue/200': 'B7D7E6',
  'blue/300': '8FBFD6',
  'yellow/100': 'FFF0C2',
  'yellow/400': 'FFC93C',
  'red/600': 'C02F1D',
}

const FILL = ['FRAME_FILL', 'SHAPE_FILL']
const TEXT = ['TEXT_FILL']
const STROKE = ['STROKE_COLOR']
const ANY = ['ALL_SCOPES']

const THEME = {
  'surface/page': ['slate/50', FILL],
  'surface/card': ['white', FILL],
  'surface/quiet': ['slate/100', FILL],
  'surface/success': ['green/100', FILL],
  'surface/notice': ['yellow/100', FILL],
  'surface/ticket': ['green/800', FILL],
  'action/primary': ['green/600', FILL],
  'text/default': ['slate/900', TEXT],
  'text/muted': ['slate/500', TEXT],
  'text/link': ['green/600', TEXT],
  'text/success': ['green/800', TEXT],
  'text/danger': ['red/600', TEXT],
  'text/on-action': ['white', TEXT],
  'border/default': ['slate/200', STROKE],
  'border/danger': ['red/600', STROKE],
  'icon/default': ['slate/900', STROKE],
  'icon/muted': ['slate/500', STROKE],
  'icon/active': ['green/600', STROKE],
  'route/line': ['yellow/400', ANY],
  'route/stop': ['slate/900', ANY],
  'art/sky': ['blue/100', FILL],
  'art/sun': ['white', FILL],
  'art/peak-far': ['blue/200', FILL],
  'art/peak-near': ['blue/300', FILL],
  'art/hill': ['green/300', FILL],
  'art/wood': ['green/600', FILL],
  'art/shore': ['green/800', FILL],
  'art/pine': ['green/900', FILL],
  'art/stone': ['slate/50', FILL],
  'art/train': ['yellow/400', FILL],
  'art/window': ['slate/900', FILL],
}

const CAMPAIGN = { 'offer/highlight': '5B4BB7' }

const SIZES = { 'space/4': 4, 'space/8': 8, 'space/12': 12, 'space/16': 16, 'space/20': 20, 'space/24': 24, 'radius/10': 10, 'radius/14': 14, 'radius/20': 20 }

const TYPE = {
  Display: { size: 34, line: 38, weight: 'bold', tracking: -2 },
  Title: { size: 22, line: 28, weight: 'semibold', tracking: -1 },
  Heading: { size: 17, line: 24, weight: 'semibold', tracking: -0.5 },
  Body: { size: 15, line: 22, weight: 'regular', tracking: 0 },
  Strong: { size: 15, line: 22, weight: 'medium', tracking: 0 },
  Small: { size: 13, line: 18, weight: 'regular', tracking: 0 },
}

const ICONS = {
  back: 'M15 5l-7 7 7 7',
  swap: 'M8 4v15m0 0l-4-4m4 4l4-4M16 20V5m0 0l-4 4m4-4l4 4',
  calendar: 'M5 7h14v12H5zM5 11h14M9 4v4M15 4v4',
  person: 'M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5zM5 20c.6-3.6 3.3-5.5 7-5.5s6.400 1.900 7 5.500',
  train: 'M7 4h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM5 11h14M8 21l2-4M16 21l-2-4',
  ticket: 'M4 7h16v3.500a1.500 1.500 0 0 0 0 3V17H4v-3.500a1.500 1.500 0 0 0 0-3zM14 7v10',
  clock: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 8v4.500l3 1.500',
}

const tokens = {}
const styles = {}
const fonts = {}
const kit = {}

function rgb(hex) {
  const [r, g, b] = [0, 2, 4].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
  return { r, g, b }
}

function paint(colour) {
  if (!colour) return []
  if (!(colour in tokens)) return [{ type: 'SOLID', color: rgb(colour) }]
  return [figma.variables.setBoundVariableForPaint({ type: 'SOLID', color: rgb('000000') }, 'color', tokens[colour])]
}

function useSize(node, field, group, value) {
  const token = tokens[`${group}/${value}`]
  if (token) node.setBoundVariable(field, token)
  else node[field] = value
}

function setSize(node, axis, value) {
  const field = axis === 'w' ? 'layoutSizingHorizontal' : 'layoutSizingVertical'
  if (value === 'fill') node[field] = 'FILL'
  else if (value === 'hug') node[field] = 'HUG'
}

function box(parent, name, options = {}) {
  const { type = 'frame', flow, gap = 0, pad = [0, 0, 0, 0], fill, stroke, radius = 0, w = 'hug', h = 'hug', x, y, align = 'MIN', justify = 'MIN', clip = false, shadow = false } = options
  const node = type === 'component' ? figma.createComponent() : figma.createFrame()
  parent.appendChild(node)
  node.name = name
  node.fills = paint(fill)
  node.clipsContent = clip
  if (typeof w === 'number' || typeof h === 'number') node.resize(typeof w === 'number' ? w : 100, typeof h === 'number' ? h : 100)
  if (flow) {
    node.layoutMode = flow === 'row' ? 'HORIZONTAL' : 'VERTICAL'
    node.primaryAxisSizingMode = 'FIXED'
    node.counterAxisSizingMode = 'FIXED'
    useSize(node, 'itemSpacing', 'space', gap)
    ;['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].forEach((field, index) => useSize(node, field, 'space', pad[index]))
    node.primaryAxisAlignItems = justify
    node.counterAxisAlignItems = align
  }
  if (radius) for (const corner of ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius']) useSize(node, corner, 'radius', radius)
  if (stroke) {
    node.strokes = paint(stroke)
    node.strokeWeight = 1
  }
  if (shadow) node.effects = [{ type: 'DROP_SHADOW', color: { ...rgb('07302A'), a: 0.14 }, offset: { x: 0, y: 12 }, radius: 32, spread: -8, visible: true, blendMode: 'NORMAL' }]
  if (x !== undefined) {
    if (parent.layoutMode && parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE'
    node.x = x
    node.y = y
  }
  if (flow || w === 'fill') setSize(node, 'w', w)
  if (flow || h === 'fill') setSize(node, 'h', h)
  return node
}

async function write(parent, words, style, colour, { name = words, w = 'hug', x, y, align = 'LEFT' } = {}) {
  const text = figma.createText()
  parent.appendChild(text)
  text.fontName = fonts[TYPE[style].weight]
  text.characters = words
  await text.setTextStyleIdAsync(styles[style].id)
  text.name = name
  text.fills = paint(colour)
  text.textAlignHorizontal = align
  if (w === 'fill') text.layoutSizingHorizontal = 'FILL'
  if (x !== undefined) {
    if (parent.layoutMode && parent.layoutMode !== 'NONE') text.layoutPositioning = 'ABSOLUTE'
    text.x = x
    text.y = y
  }
  return text
}

function drawing(parent, name, width, height, body, { x, y } = {}) {
  const used = []
  const markup = body.replace(/\{([^}]+)\}/g, (_, colour) => {
    if (!used.includes(colour)) used.push(colour)
    return `#0000${(used.indexOf(colour) + 1).toString(16).padStart(2, '0')}`
  })
  const node = figma.createNodeFromSvg(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">${markup}</svg>`)
  parent.appendChild(node)
  node.name = name
  const bind = (paints) => (paints.length > 0 && paints[0].type === 'SOLID' ? paint(used[Math.round(paints[0].color.b * 255) - 1]) : paints)
  for (const part of node.findAll((child) => 'fills' in child && child.type !== 'GROUP' && child.type !== 'FRAME')) {
    part.fills = bind(part.fills)
    part.strokes = bind(part.strokes)
    if (part.name === 'Vector') part.name = 'Shape'
  }
  if (x !== undefined) {
    if (parent.layoutMode && parent.layoutMode !== 'NONE') node.layoutPositioning = 'ABSOLUTE'
    node.x = x
    node.y = y
  }
  return node
}

function icon(parent, name, colour = 'icon/default', place = {}) {
  return drawing(parent, `Icon ${name}`, 24, 24, `<path d="${ICONS[name]}" stroke="{${colour}}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/>`, place)
}

function landscape(parent, width, height, { train = 0.5, deckAt = 0.66, x = 0, y = 0 } = {}) {
  const px = (part) => (part * width).toFixed(1)
  const py = (part) => (part * height).toFixed(1)
  const unit = height / 330
  const deck = height * deckAt
  const rise = 9 * unit
  const span = 46 * unit
  const arch = 17 * unit
  const spring = deck + rise + arch + 5 * unit
  const foot = height * 0.92

  const arches = Array.from({ length: Math.ceil(width / span) + 1 }, (_, index) => {
    const left = index * span - span / 3
    return `M${left} ${foot}V${spring}A${arch} ${arch} 0 0 1 ${left + arch * 2} ${spring}V${foot}Z`
  }).join('')

  const pines = Array.from({ length: Math.ceil(width / (30 * unit)) }, (_, index) => {
    const tall = (30 + ((index * 37) % 26)) * unit
    const middle = index * 30 * unit + ((index * 13) % 11) * unit
    const ground = height * 0.97
    const wide = tall * 0.24
    return `M${middle} ${ground - tall}L${middle + wide} ${ground}H${middle - wide}Z`
  }).join('')

  const carriage = 74 * unit
  const tall = 24 * unit
  const start = width * train - carriage * 1.5
  const cars = [0, 1, 2].map((index) => {
    const left = start + index * (carriage + 3 * unit)
    const nose = index === 2 ? 15 * unit : 4 * unit
    const tail = index === 0 ? 15 * unit : 4 * unit
    const top = deck - tall - 2 * unit
    const windows = [0, 1, 2, 3].map((pane) => `<rect x="${left + (12 + pane * 13.5) * unit}" y="${top + 6 * unit}" width="${9.5 * unit}" height="${8 * unit}" rx="${2 * unit}" fill="{art/window}" id="Window"/>`).join('')
    return `<path id="Carriage" d="M${left + tail} ${top}H${left + carriage - nose}Q${left + carriage} ${top} ${left + carriage} ${top + tall}H${left}Q${left} ${top} ${left + tail} ${top}Z" fill="{art/train}"/>${windows}`
  }).join('')

  return drawing(parent, 'Landscape', width, height, `
    <rect id="Sky" width="${width}" height="${height}" fill="{art/sky}"/>
    <circle id="Sun" cx="${px(0.74)}" cy="${py(0.27)}" r="${26 * unit}" fill="{art/sun}"/>
    <path d="M0 ${py(0.47)}L${px(0.13)} ${py(0.33)}L${px(0.21)} ${py(0.39)}L${px(0.37)} ${py(0.23)}L${px(0.5)} ${py(0.37)}L${px(0.6)} ${py(0.31)}L${px(0.78)} ${py(0.44)}L${px(0.9)} ${py(0.36)}L${width} ${py(0.42)}V${height}H0Z" fill="{art/peak-far}" id="Far peaks"/>
    <path d="M0 ${py(0.55)}C${px(0.14)} ${py(0.47)} ${px(0.22)} ${py(0.45)} ${px(0.34)} ${py(0.51)}S${px(0.58)} ${py(0.57)} ${px(0.7)} ${py(0.47)}S${px(0.9)} ${py(0.43)} ${width} ${py(0.49)}V${height}H0Z" fill="{art/peak-near}" id="Near peaks"/>
    <path d="M0 ${py(0.61)}C${px(0.2)} ${py(0.53)} ${px(0.4)} ${py(0.63)} ${px(0.58)} ${py(0.61)}S${px(0.86)} ${py(0.52)} ${width} ${py(0.57)}V${height}H0Z" fill="{art/hill}" id="Hill"/>
    <path d="M0 ${py(0.76)}C${px(0.22)} ${py(0.68)} ${px(0.4)} ${py(0.8)} ${px(0.62)} ${py(0.76)}S${px(0.9)} ${py(0.7)} ${width} ${py(0.74)}V${height}H0Z" fill="{art/wood}" id="Wood"/>
    <path fill-rule="evenodd" clip-rule="evenodd" d="M0 ${deck}H${width}V${foot}H0Z${arches}" fill="{art/stone}" id="Viaduct"/>
    ${cars}
    <path d="M0 ${py(0.86)}C${px(0.25)} ${py(0.8)} ${px(0.5)} ${py(0.93)} ${px(0.72)} ${py(0.89)}S${px(0.94)} ${py(0.84)} ${width} ${py(0.86)}V${height}H0Z" fill="{art/shore}" id="Shore"/>
    <path d="${pines}M0 ${py(0.96)}H${width}V${height}H0Z" fill="{art/pine}" id="Pines"/>`, { x, y })
}

function ticketCode(parent, size) {
  const cells = 25
  const cell = size / cells
  let seed = 41
  let path = ''
  for (let row = 0; row < cells; row += 1) {
    for (let column = 0; column < cells; column += 1) {
      seed = (seed * 1103515245 + 12345) % 2147483648
      const ring = Math.max(Math.abs(row - 12), Math.abs(column - 12))
      const dark = ring <= 5 ? ring % 2 === 0 : (seed >> 12) % 2 === 0
      if (dark) path += `M${(column * cell).toFixed(2)} ${(row * cell).toFixed(2)}h${cell.toFixed(2)}v${cell.toFixed(2)}h-${cell.toFixed(2)}z`
    }
  }
  return drawing(parent, 'Ticket code', size, size, `<path d="${path}" fill="{art/window}"/>`)
}

async function makeTokens() {
  const [palette, theme, sizes, campaign] = ['Palette', 'Theme', 'Layout', 'Campaign'].map((name) => figma.variables.createVariableCollection(name))
  for (const [name, hex] of Object.entries(PALETTE)) {
    tokens[name] = figma.variables.createVariable(name, palette, 'COLOR')
    tokens[name].setValueForMode(palette.modes[0].modeId, rgb(hex))
  }
  for (const [name, [target, scopes]] of Object.entries(THEME)) {
    tokens[name] = figma.variables.createVariable(name, theme, 'COLOR')
    tokens[name].setValueForMode(theme.modes[0].modeId, figma.variables.createVariableAlias(tokens[target]))
    tokens[name].scopes = scopes
  }
  for (const [name, value] of Object.entries(SIZES)) {
    tokens[name] = figma.variables.createVariable(name, sizes, 'FLOAT')
    tokens[name].setValueForMode(sizes.modes[0].modeId, value)
  }
  for (const [name, hex] of Object.entries(CAMPAIGN)) {
    tokens[name] = figma.variables.createVariable(name, campaign, 'COLOR')
    tokens[name].setValueForMode(campaign.modes[0].modeId, rgb(hex))
    tokens[name].scopes = FILL
  }

  const available = await figma.listAvailableFontsAsync()
  const family = ['Schibsted Grotesk', 'Inter'].find((name) => available.some((font) => font.fontName.family === name))
  for (const weight of ['regular', 'medium', 'semibold', 'bold']) {
    fonts[weight] = available.find(({ fontName }) => fontName.family === family && fontName.style.toLowerCase().replace(' ', '') === weight).fontName
  }
  await Promise.all(Object.values(fonts).map((font) => figma.loadFontAsync(font)))
  for (const [name, { size, line, weight, tracking }] of Object.entries(TYPE)) {
    const style = figma.createTextStyle()
    style.name = name
    style.fontName = fonts[weight]
    style.fontSize = size
    style.lineHeight = { unit: 'PIXELS', value: line }
    style.letterSpacing = { unit: 'PERCENT', value: tracking }
    styles[name] = style
  }
}

function variants(parent, name, components, texts) {
  const set = figma.combineAsVariants(components, parent)
  set.name = name
  set.layoutMode = 'HORIZONTAL'
  set.itemSpacing = 24
  set.primaryAxisSizingMode = 'AUTO'
  set.counterAxisSizingMode = 'AUTO'
  set.paddingTop = set.paddingRight = set.paddingBottom = set.paddingLeft = 24
  set.fills = []
  set.strokes = paint('border/default')
  set.dashPattern = [6, 6]
  set.cornerRadius = 14
  exposeTexts(set, components, texts)
  return set
}

function exposeTexts(owner, components, texts) {
  for (const label of texts) {
    const layers = components.map((component) => component.findOne((node) => node.type === 'TEXT' && node.name === label)).filter(Boolean)
    const key = owner.addComponentProperty(label, 'TEXT', layers[0].characters)
    for (const layer of layers) layer.componentPropertyReferences = { characters: key }
  }
}

function use(parent, component, texts = {}, { name, w } = {}) {
  const instance = component.createInstance()
  parent.appendChild(instance)
  if (name) instance.name = name
  const keys = Object.keys(instance.componentProperties)
  instance.setProperties(Object.fromEntries(Object.entries(texts).map(([label, words]) => [keys.find((key) => key.startsWith(`${label}#`)), words])))
  if (w === 'fill') instance.layoutSizingHorizontal = 'FILL'
  return instance
}

async function makeComponents(parent) {
  async function button(kind, fill, colour, stroke) {
    const node = box(parent, `Kind=${kind}`, { type: 'component', flow: 'row', w: 342, h: 52, radius: 14, fill, stroke, align: 'CENTER', justify: 'CENTER' })
    await write(node, 'Find trains', 'Heading', colour, { name: 'Label' })
    return node
  }
  const buttons = [await button('Primary', 'action/primary', 'text/on-action'), await button('Secondary', 'surface/card', 'text/link', 'border/default')]
  variants(parent, 'Button', buttons, ['Label'])
  kit.button = buttons[0]

  async function field(state, border) {
    const node = box(parent, `State=${state}`, { type: 'component', flow: 'row', w: 342, h: 52, radius: 14, fill: 'surface/card', stroke: border, align: 'CENTER', gap: 12, pad: [0, 16, 0, 16] })
    await write(node, 'Card number', 'Body', 'text/muted', { name: 'Name' })
    await write(node, '4242 4242 4242 4242', 'Strong', 'text/default', { name: 'Value', w: 'fill', align: 'RIGHT' })
    return node
  }
  const fields = [await field('Default', 'border/default'), await field('Error', 'border/danger')]
  variants(parent, 'Text field', fields, ['Name', 'Value'])
  kit.field = fields[1]

  async function tag(tone, fill, colour) {
    const node = box(parent, `Tone=${tone}`, { type: 'component', flow: 'row', radius: 10, fill, pad: [4, 8, 4, 8] })
    await write(node, 'Lowest fare', 'Small', colour, { name: 'Label' })
    return node
  }
  const tags = [await tag('Success', 'surface/success', 'text/success'), await tag('Notice', 'surface/notice', 'text/default')]
  variants(parent, 'Tag', tags, ['Label'])
  ;[kit.success, kit.notice] = tags

  const fare = box(parent, 'Fare line', { type: 'component', flow: 'row', w: 310, h: 'hug', gap: 12 })
  await write(fare, '2 adults', 'Body', 'text/muted', { name: 'Item', w: 'fill' })
  await write(fare, '€36.00', 'Body', 'text/default', { name: 'Price' })
  exposeTexts(fare, [fare], ['Item', 'Price'])
  kit.fare = fare

  const status = box(parent, 'Status bar', { type: 'component', flow: 'row', w: 390, h: 48, pad: [12, 24, 0, 24], align: 'CENTER', justify: 'SPACE_BETWEEN' })
  await write(status, '08:41', 'Strong', 'text/default', { name: 'Time' })
  drawing(status, 'Signal and battery', 50, 14, '<path d="M1 11h3v2H1zM6 8h3v5H6zM11 5h3v8h-3zM16 2h3v11h-3z" fill="{art/window}"/><rect x="26" y="2.500" width="20" height="10" rx="3" stroke="{icon/default}"/><rect x="28" y="4.500" width="13" height="6" rx="1.500" fill="{art/window}"/><path d="M48 6v3" stroke="{icon/default}" stroke-width="2" stroke-linecap="round"/>')
  kit.status = status

  const tabs = box(parent, 'Tab bar', { type: 'component', flow: 'row', w: 390, h: 84, fill: 'surface/card', pad: [12, 24, 0, 24], justify: 'SPACE_BETWEEN' })
  for (const [name, words, active] of [['train', 'Trains', true], ['ticket', 'Tickets', false], ['person', 'Account', false]]) {
    const tab = box(tabs, words, { flow: 'column', w: 96, gap: 4, align: 'CENTER' })
    icon(tab, name, active ? 'icon/active' : 'icon/muted')
    await write(tab, words, 'Small', active ? 'text/link' : 'text/muted')
  }
  kit.tabs = tabs

  const departure = box(parent, 'Departure', { type: 'component', flow: 'column', w: 342, gap: 12, pad: [16, 16, 16, 16], radius: 14, fill: 'surface/card' })
  const times = box(departure, 'Times', { flow: 'row', w: 'fill', gap: 12, align: 'CENTER' })
  await write(times, '09:12', 'Title', 'text/default', { name: 'Leaves' })
  const track = drawing(times, 'Track', 60, 12, '<path d="M6 6H54" stroke="{route/line}" stroke-width="4"/><circle cx="6" cy="6" r="4" fill="{surface/card}" stroke="{route/stop}" stroke-width="2.500"/><circle cx="54" cy="6" r="4" fill="{route/stop}" stroke="{route/stop}" stroke-width="2.500"/>')
  track.name = 'Track'
  await write(times, '11:47', 'Title', 'text/default', { name: 'Arrives' })
  await write(times, '€21.00', 'Title', 'text/default', { name: 'Price', w: 'fill', align: 'RIGHT' })
  await write(departure, '2 h 35 min, direct', 'Body', 'text/muted', { name: 'Length' })
  exposeTexts(departure, [departure], ['Leaves', 'Arrives', 'Price', 'Length'])
  kit.departure = departure
}

async function drawSystem(page) {
  const board = box(page, 'Tarnline design system', { flow: 'column', w: 1600, gap: 72, pad: [80, 80, 80, 80], fill: 'surface/card', radius: 20 })
  async function section(title, note) {
    const node = box(board, title, { flow: 'column', w: 'fill', gap: 24 })
    await write(node, title, 'Display', 'text/default')
    await write(node, note, 'Body', 'text/muted')
    return node
  }

  const colour = await section('Palette', 'Base tokens. They name a colour, not a use. Only theme tokens point to them.')
  const swatches = box(colour, 'Swatches', { flow: 'row', w: 'fill', gap: 16 })
  swatches.layoutWrap = 'WRAP'
  swatches.counterAxisSpacing = 24
  for (const [name, hex] of Object.entries(PALETTE)) {
    const item = box(swatches, name, { flow: 'column', w: 144, gap: 8 })
    box(item, 'Swatch', { w: 144, h: 88, fill: name, radius: 14, stroke: 'border/default' })
    await write(item, name, 'Strong', 'text/default')
    await write(item, hex, 'Small', 'text/muted')
  }

  const roles = await section('Theme', 'Role tokens. They say what a colour is for. Screens and components use these.')
  const list = box(roles, 'Roles', { flow: 'row', w: 'fill', gap: 16 })
  list.layoutWrap = 'WRAP'
  list.counterAxisSpacing = 16
  for (const [name, [target]] of Object.entries(THEME)) {
    const item = box(list, name, { flow: 'row', w: 274, gap: 12, align: 'CENTER' })
    box(item, 'Swatch', { w: 40, h: 40, fill: target, radius: 10, stroke: 'border/default' })
    const words = box(item, 'Names', { flow: 'column', w: 'fill' })
    await write(words, name, 'Strong', 'text/default')
    await write(words, target, 'Small', 'text/muted')
  }

  const type = await section('Type', `${fonts.regular.family}, six styles.`)
  for (const [name, { size, line }] of Object.entries(TYPE)) {
    const row = box(type, name, { flow: 'row', w: 'fill', gap: 24, align: 'CENTER' })
    const label = box(row, 'Name', { flow: 'column', w: 240 })
    await write(label, name, 'Strong', 'text/default')
    await write(label, `${size} on ${line}`, 'Small', 'text/muted')
    await write(row, 'The 09:12 to Pike End calls at Hollow Tarn', name, 'text/default', { name: 'Specimen' })
  }

  const parts = await section('Components', 'Every part the screens are built from.')
  await makeComponents(box(parts, 'Parts', { flow: 'column', w: 'fill', gap: 24, pad: [24, 24, 24, 24], radius: 20, fill: 'surface/page' }))
}

async function drawCover(page) {
  const cover = box(page, 'Cover', { w: 1600, h: 960, fill: 'art/sky', clip: true })
  landscape(cover, 1600, 960, { train: 0.56 })
  const name = await write(cover, 'Tarnline', 'Display', 'text/default', { x: 96, y: 88 })
  name.fontSize = 136
  name.lineHeight = { unit: 'PIXELS', value: 140 }
  const note = await write(cover, 'Train tickets for the lakes', 'Title', 'text/default', { x: 104, y: 244 })
  note.fontSize = 36
  note.lineHeight = { unit: 'PIXELS', value: 44 }
}

function screen(page, name, index, fill = 'surface/page') {
  return box(page, name, { w: 390, h: 844, x: index * 470, y: 0, fill, radius: 36, clip: true })
}

function homeBar(parent, colour = 'art/window') {
  drawing(parent, 'Home bar', 136, 5, `<rect width="136" height="5" rx="2.500" fill="{${colour}}"/>`, { x: 127, y: 831 })
}

async function drawFind(page) {
  const view = screen(page, 'Find a train', 0)
  landscape(view, 390, 356, { train: 0.6, deckAt: 0.55 })
  use(view, kit.status)
  await write(view, 'Where to?', 'Display', 'text/default', { x: 24, y: 64 })

  const card = box(view, 'Search', { flow: 'column', w: 358, gap: 16, pad: [20, 16, 16, 16], x: 16, y: 300, radius: 20, fill: 'surface/card', shadow: true })
  const route = box(card, 'Route', { flow: 'row', w: 'fill', gap: 12, align: 'CENTER' })
  drawing(route, 'Route line', 16, 76, '<path d="M8 10V66" stroke="{route/line}" stroke-width="4"/><circle cx="8" cy="10" r="5" fill="{surface/card}" stroke="{route/stop}" stroke-width="3"/><circle cx="8" cy="66" r="5" fill="{route/stop}" stroke="{route/stop}" stroke-width="3"/>')
  const stations = box(route, 'Stations', { flow: 'column', w: 'fill', gap: 12 })
  for (const [label, station] of [['From', 'Ashmere'], ['To', 'Pike End']]) {
    const stop = box(stations, label, { flow: 'column', w: 'fill' })
    await write(stop, label, 'Small', 'text/muted')
    await write(stop, station, 'Heading', 'text/default')
  }
  icon(route, 'swap')
  const options = box(card, 'Options', { flow: 'row', w: 'fill', gap: 8 })
  for (const [name, words] of [['calendar', 'Sat 17 Jan'], ['person', '2 adults']]) {
    const option = box(options, words, { flow: 'row', w: 'fill', h: 48, gap: 8, pad: [0, 12, 0, 12], radius: 14, fill: 'surface/quiet', align: 'CENTER' })
    icon(option, name)
    await write(option, words, 'Strong', 'text/default')
  }
  use(card, kit.button, { Label: 'Find trains' }, { w: 'fill' })

  await write(view, 'Your usual trips', 'Heading', 'text/default', { x: 24, y: 588 })
  const trips = box(view, 'Usual trips', { flow: 'column', w: 358, x: 16, y: 624, radius: 14, fill: 'surface/card' })
  for (const [name, note] of [['Ashmere to Hollow Tarn', 'Weekdays, 07:52'], ['Stennick to Ashmere', 'Fridays, 18:10']]) {
    const trip = box(trips, name, { flow: 'row', w: 'fill', gap: 12, pad: [12, 16, 12, 16], align: 'CENTER' })
    icon(trip, 'clock', 'icon/muted')
    const words = box(trip, 'Trip', { flow: 'column', w: 'fill' })
    await write(words, name, 'Strong', 'text/default')
    await write(words, note, 'Small', 'text/muted')
  }
  const tabs = use(view, kit.tabs)
  tabs.y = 760
  homeBar(view)
}

async function header(view, title, note) {
  const bar = box(view, 'Header', { flow: 'row', w: 390, h: 64, x: 0, y: 48, gap: 12, pad: [0, 24, 0, 16], align: 'CENTER' })
  icon(bar, 'back')
  const words = box(bar, 'Title', { flow: 'column', w: 'fill' })
  await write(words, title, 'Heading', 'text/default')
  await write(words, note, 'Small', 'text/muted')
}

async function drawChoose(page) {
  const view = screen(page, 'Choose a train', 1)
  use(view, kit.status)
  await header(view, 'Ashmere to Pike End', '2 adults')
  const days = box(view, 'Days', { flow: 'row', w: 358, x: 16, y: 124, gap: 8 })
  for (const [day, date, chosen] of [['Thu', '15', false], ['Fri', '16', false], ['Sat', '17', true], ['Sun', '18', false], ['Mon', '19', false]]) {
    const item = box(days, `${day} ${date}`, { flow: 'column', w: 'fill', h: 64, radius: 14, fill: chosen ? 'action/primary' : 'surface/card', align: 'CENTER', justify: 'CENTER' })
    await write(item, day, 'Small', chosen ? 'text/on-action' : 'text/muted')
    await write(item, date, 'Heading', chosen ? 'text/on-action' : 'text/default')
  }
  const list = box(view, 'Departures', { flow: 'column', w: 358, x: 16, y: 212, gap: 12 })
  const trains = [
    ['07:52', '10:31', '€24.00', '2 h 39 min, direct'],
    ['09:12', '11:47', '€21.00', '2 h 35 min, direct', ['success', 'Lowest fare'], ['notice', 'Lakeside route']],
    ['10:52', '13:40', '€26.00', '2 h 48 min, 1 change'],
    ['12:12', '14:47', '€29.00', '2 h 35 min, direct', ['notice', 'Lakeside route']],
    ['14:52', '17:31', '€24.00', '2 h 39 min, direct'],
  ]
  for (const [leaves, arrives, price, length, ...tags] of trains) {
    const row = box(list, `${leaves} to Pike End`, { flow: 'column', w: 'fill', radius: 14, fill: 'surface/card' })
    use(row, kit.departure, { Leaves: leaves, Arrives: arrives, Price: price, Length: length }, { w: 'fill' })
    if (tags.length === 0) continue
    const line = box(row, 'Tags', { flow: 'row', w: 'fill', gap: 8, pad: [0, 16, 16, 16] })
    for (const [tone, words] of tags) use(line, kit[tone], { Label: words })
  }
  homeBar(view)
}

async function drawPay(page) {
  const view = screen(page, 'Review and pay', 2)
  use(view, kit.status)
  await header(view, 'Review and pay', 'Sat 17 Jan')

  const trip = box(view, 'Trip', { flow: 'row', w: 358, x: 16, y: 120, gap: 12, pad: [16, 16, 16, 16], radius: 20, fill: 'surface/card' })
  drawing(trip, 'Route line', 16, 124, '<path d="M8 11V113" stroke="{route/line}" stroke-width="4"/><circle cx="8" cy="11" r="5" fill="{surface/card}" stroke="{route/stop}" stroke-width="3"/><circle cx="8" cy="62" r="4" fill="{surface/card}" stroke="{route/stop}" stroke-width="2.500"/><circle cx="8" cy="113" r="5" fill="{route/stop}" stroke="{route/stop}" stroke-width="3"/>')
  const stops = box(trip, 'Stops', { flow: 'column', w: 'fill', h: 124, justify: 'SPACE_BETWEEN' })
  for (const [station, time, strong] of [['Ashmere', '09:12', true], ['Hollow Tarn', '10:26', false], ['Pike End', '11:47', true]]) {
    const stop = box(stops, station, { flow: 'row', w: 'fill' })
    await write(stop, station, strong ? 'Heading' : 'Body', strong ? 'text/default' : 'text/muted', { name: 'Station', w: 'fill' })
    await write(stop, time, strong ? 'Heading' : 'Body', strong ? 'text/default' : 'text/muted', { name: 'Time' })
  }

  const seats = box(view, 'Seats', { flow: 'row', w: 358, x: 16, y: 288, pad: [12, 16, 12, 16], radius: 14, fill: 'surface/card' })
  await write(seats, 'Coach B, seats 14 and 15', 'Strong', 'text/default', { w: 'fill' })
  await write(seats, 'Change', 'Strong', 'green/600', { name: 'Change seats link' })

  const fares = box(view, 'Fares', { flow: 'column', w: 358, x: 16, y: 346, gap: 12, pad: [16, 16, 16, 16], radius: 20, fill: 'surface/card' })
  use(fares, kit.fare, { Item: '2 adults, one way', Price: '€42.00' }, { w: 'fill' })
  use(fares, kit.fare, { Item: 'Window seats', Price: 'Free' }, { w: 'fill' })
  const divider = figma.createLine()
  fares.appendChild(divider)
  divider.name = 'Divider'
  divider.strokes = paint('CFD9DC')
  divider.layoutSizingHorizontal = 'FILL'
  const total = box(fares, 'Total', { flow: 'row', w: 'fill' })
  await write(total, 'Total', 'Title', 'text/default', { w: 'fill' })
  await write(total, '€42.00', 'Title', '10242B', { name: 'Order total' })

  const notice = box(view, 'Refund notice', { flow: 'row', w: 358, x: 16, y: 502, gap: 12, pad: [12, 16, 12, 16], radius: 14, fill: 'FFF0C2', align: 'CENTER' })
  icon(notice, 'clock')
  await write(notice, 'Cancel free until 08:12 on Saturday', 'Body', 'text/default', { w: 'fill' })

  const card = use(view, kit.field, { Value: '4242 4242 42' }, { name: 'Card number' })
  card.x = 16
  card.y = 564
  card.resize(358, 52)
  await write(view, 'Enter all 16 digits of the card number', 'Small', 'red/600', { name: 'Card error', x: 32, y: 624 })

  const pay = use(view, kit.button, { Label: 'Pay €42.00' }, { name: 'Pay button' })
  pay.x = 16
  pay.y = 752
  pay.resize(358, 52)
  pay.fills = paint('green/600')
  await write(view, 'You get your tickets as soon as you pay', 'Small', 'text/muted', { x: 75, y: 720 })
  homeBar(view)
  return pay
}

async function drawTicket(page) {
  const view = screen(page, 'Ticket', 3, 'surface/ticket')
  const ticket = box(view, 'Ticket', { flow: 'column', w: 342, x: 24, y: 64, radius: 20, fill: 'surface/card', clip: true })
  const scene = landscape(ticket, 342, 220, { train: 0.55 })
  scene.layoutPositioning = 'AUTO'
  const body = box(ticket, 'Details', { flow: 'column', w: 'fill', gap: 20, pad: [20, 20, 20, 20] })
  const route = box(body, 'Route', { flow: 'row', w: 'fill' })
  for (const [station, time, align] of [['Ashmere', '09:12', 'LEFT'], ['Pike End', '11:47', 'RIGHT']]) {
    const stop = box(route, station, { flow: 'column', w: 'fill' })
    await write(stop, time, 'Display', 'text/default', { w: 'fill', align })
    await write(stop, station, 'Strong', 'text/muted', { w: 'fill', align })
  }
  const facts = box(body, 'Facts', { flow: 'row', w: 'fill', justify: 'SPACE_BETWEEN' })
  for (const [label, value] of [['Date', 'Sat 17 Jan'], ['Coach', 'B'], ['Seats', '14 and 15']]) {
    const fact = box(facts, label, { flow: 'column' })
    await write(fact, label, 'Small', 'text/muted')
    await write(fact, value, 'Heading', 'text/default')
  }
  const code = box(body, 'Code', { flow: 'column', w: 'fill', align: 'CENTER', pad: [8, 0, 8, 0] })
  ticketCode(code, 188)
  await write(view, 'Show this to the guard on board', 'Strong', 'text/on-action', { w: 'hug', x: 86, y: 756 })
  homeBar(view, 'surface/card')
}

async function drawOffer(page) {
  const view = screen(page, 'Lakes weekend', 0)
  use(view, kit.status)
  await header(view, 'Lakes weekend', 'Fri 23 to Sun 25 Jan')

  const picture = box(view, 'Picture', { w: 358, h: 220, x: 16, y: 124, radius: 20, clip: true })
  landscape(picture, 358, 220, { train: 0.55 })
  const price = box(view, 'Price tag', { flow: 'row', x: 32, y: 140, radius: 10, fill: '5B4BB7', pad: [8, 12, 8, 12] })
  await write(price, '€32 return', 'Heading', 'text/on-action', { name: 'Price' })

  const words = box(view, 'About', { flow: 'column', w: 358, x: 16, y: 368, gap: 8 })
  await write(words, 'Ashmere to Pike End', 'Title', 'text/default', { w: 'fill' })
  await write(words, 'Any train there on Friday, any train back on Sunday.', 'Body', 'text/muted', { w: 'fill' })

  const seats = box(view, 'Seats badge', { flow: 'row', w: 358, x: 16, y: 476, gap: 12, pad: [12, 16, 12, 16], radius: 14, fill: '14AE5C', align: 'CENTER' })
  icon(seats, 'train')
  await write(seats, 'Seats left on every train', 'Strong', 'text/default', { w: 'fill' })
  const deadline = box(view, 'Deadline notice', { flow: 'row', w: 358, x: 16, y: 536, gap: 12, pad: [12, 16, 12, 16], radius: 14, fill: 'FFEFC0', align: 'CENTER' })
  icon(deadline, 'clock')
  await write(deadline, 'Book by Thursday at 20:00', 'Body', 'text/default', { w: 'fill' })

  const book = use(view, kit.button, { Label: 'Book the weekend' }, { name: 'Book button' })
  book.x = 16
  book.y = 752
  book.resize(358, 52)
  homeBar(view)
}

async function draw() {
  const made = figma.root.getPluginData('sample') === 'tarnline'
  const first = figma.root.children[0]
  await first.loadAsync()
  const collections = await figma.variables.getLocalVariableCollectionsAsync()
  const textStyles = await figma.getLocalTextStylesAsync()
  const isEmpty = [figma.root.children.slice(1), first.children, collections, textStyles].every((items) => items.length === 0)
  if (!made && !isEmpty) {
    figma.closePlugin('Run this in a new, empty file')
    return
  }

  for (const page of figma.root.children.slice(1)) {
    if (page === figma.currentPage) await figma.setCurrentPageAsync(first)
    page.remove()
  }
  await figma.setCurrentPageAsync(first)
  for (const node of [...first.children]) node.remove()
  for (const collection of collections) collection.remove()
  for (const style of textStyles) style.remove()
  figma.root.setPluginData('sample', 'tarnline')

  await makeTokens()
  first.name = 'Cover'
  await drawCover(first)

  const system = figma.createPage()
  system.name = 'Design system'
  await figma.setCurrentPageAsync(system)
  await drawSystem(system)

  const app = figma.createPage()
  app.name = 'Tickets app'
  await figma.setCurrentPageAsync(app)
  app.backgrounds = [{ type: 'SOLID', color: rgb('DDE4E7') }]
  await drawFind(app)
  await drawChoose(app)
  await drawPay(app)
  await drawTicket(app)

  const offers = figma.createPage()
  offers.name = 'Offers'
  await figma.setCurrentPageAsync(offers)
  offers.backgrounds = [{ type: 'SOLID', color: rgb('DDE4E7') }]
  await drawOffer(offers)
  await figma.setCurrentPageAsync(app)

  for (const page of figma.root.children) for (const node of page.findAllWithCriteria({ types: ['FRAME', 'COMPONENT', 'COMPONENT_SET', 'INSTANCE'] })) node.expanded = false
  figma.viewport.scrollAndZoomIntoView(app.children)
  figma.closePlugin('Tarnline is ready')
}

draw().catch((error) => figma.closePlugin(`Stopped: ${error.message}`))
