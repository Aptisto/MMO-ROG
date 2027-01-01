import type { Kind } from '../sim/model.ts'
import { plant } from './nature.ts'
import {
  type Brush,
  type Surface,
  poly,
  rect,
  line,
  oval,
  shadow,
  diamond,
  at,
  random,
  surface,
  wash,
} from './paint.ts'

const timber = '#5c392a',
  amber = '#db9149',
  cream = '#f7e2b0'
const stone = ['#f1deb2', '#ac9479', '#907964']
const wood = ['#c78c50', '#855033', '#65341f']
const red = ['#ffae5d', '#cb5830', '#733328', '#ed7542', '#9d3e2d']
const blue = ['#77b6cb', '#336389', '#1a3051', '#4686a9', '#213e62']
const slate = ['#97abaf', '#576e79', '#303d4b', '#718b94', '#374d59']

// A face's local x runs down a projected edge, y stays vertical.
function face(c: Brush, x: number, y: number, side: number, draw: () => void) {
  c.save()
  c.transform(side, -0.5, 0, 1, x, y)
  draw()
  c.restore()
}
function arch(c: Brush, x: number, y: number, w: number, h: number, door = false) {
  for (const [delta, color] of [
    [2, '#f1d8a3'],
    [1, '#75533e'],
    [0, '#2c2831'],
  ] as const) {
    const r = w / 2 + delta
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y - h + w / 2, r, Math.PI, 0)
    c.lineTo(x + r, y)
    c.lineTo(x - r, y)
    c.fill()
  }
  if (door) {
    rect(c, timber, x - w / 2 + 1, y - h * 0.74, w - 2, h * 0.74)
    for (let i = 2; i < w; i += 3) rect(c, '#b17847', x - w / 2 + i, y - h * 0.7, 1, h * 0.7)
    for (const dy of [0.18, 0.57]) rect(c, '#372828', x - w / 2, y - h * dy, w, 1.5)
    oval(c, '#fadb80', x - 1, y - h * 0.35, 1, 1)
  } else {
    rect(c, '#eeb45d', x - w * 0.25, y - h * 0.73, w * 0.24, h * 0.5)
    rect(c, '#372733', x - w / 2, y - h * 0.42, w, 0.9)
    rect(c, '#896448', x - w / 2 - 2, y, w + 4, 1.6)
  }
}
function masonry(c: Brush, w: number, h: number, bright: boolean) {
  const rand = random(w * 300 + h)
  for (let y = -h + 1; y < -3; y += 4) {
    for (let x = rand() * 6; x < w - 7; x += 7) {
      rect(c, rand() > 0.5 ? '#4b352523' : '#ffefcb3d', x, y, 6, 3)
      if (bright) rect(c, '#fff6ca80', x, y, 6, 0.45)
    }
  }
}
function box(c: Brush, x: number, y: number, w: number, d: number, h: number, palette = stone) {
  for (const side of [-1, 1]) {
    const len = side < 0 ? w : d
    face(c, x, y, side, () => {
      rect(c, palette[side < 0 ? 0 : 1], 0, -h, len, h)
      if (palette === stone) masonry(c, len, h, side < 0)
      rect(c, '#3c262849', 0, -h, len, 3)
      rect(c, palette[2], 0, -3, len, 3)
      rect(c, '#fff1c784', 0, -4, len, 1)
    })
  }
  poly(c, palette[0], x - w, y - h - w / 2, x, y - h, x + d, y - h - d / 2, x + d - w, y - h - (w + d) / 2)
}

function roof(c: Brush, x: number, y: number, w: number, d: number, h: number, p = red) {
  // Gable facing right. Sun falls across the broad left slope.
  const a = x + d / 2,
    b = y - d / 4 - h
  poly(c, '#4b3026', x - w - 2, y - w / 2, x, y + 2, x + d + 2, y - d / 2, a, b - 3, a - w, b - w / 2 - 3)
  poly(c, p[2], x, y, x + d, y - d / 2, a, b)
  poly(c, wash(c, b - w / 2, y, p[0], p[3], p[1]), x - w, y - w / 2, x, y, a, b, a - w, b - w / 2)
  const rows = Math.max(2, Math.round(h / 3))
  for (let i = 0; i < rows; i++) {
    const u = (d * i) / rows / 2,
      v = y + ((b - y) * i) / rows
    line(c, '#331a2245', 0.9, u - w, v - w / 2, u, v)
    line(c, '#fff3c848', 0.6, u - w, v - w / 2 - 1, u, v - 1)
    for (let j = 2 + (i % 2) * 2; j < w - 2; j += 5)
      line(c, '#2a192535', 0.65, u - j, v - j / 2, u - j + d / 2 / rows, v - j / 2 + (b - y) / rows)
  }
  line(c, p[4], 2.7, x - w, y - w / 2, x, y, a, b, x + d, y - d / 2)
  line(c, p[0], 1.3, x, y - 1, a, b - 1, x + d, y - d / 2 - 1)
  line(c, p[1], 3.8, a - w - 1, b - w / 2, a + 1, b + 1)
  line(c, p[0], 1.4, a - w - 1, b - w / 2 - 1, a + 1, b)
}
function house(c: Brush, x: number, y: number, w: number, d: number, h: number, p = red) {
  shadow(c, x + 6, y - 4, w + 12, d * 0.65)
  box(c, x, y, w, d, h)
  for (const s of [-1, 1])
    face(c, x, y, s, () => {
      const len = s < 0 ? w : d
      for (const v of [0, len - 2]) rect(c, timber, v, -h, 2, h)
      rect(c, timber, 0, -h + 4, len, 2)
      if (s === 1) arch(c, len / 2, 0, Math.min(10, len * 0.48), h * 0.7, true)
      else for (let j = 7; j < len - 4; j += 13) arch(c, j, -h * 0.23, 5, h * 0.4)
    })
  const rise = d * 0.59
  poly(c, wood[1], x, y - h, x + d, y - h - d / 2, x + d / 2, y - h - d / 4 - rise)
  line(c, timber, 2, x + d / 2, y - h - d / 4, x + d / 2, y - h - d / 4 - rise)
  box(c, x - w * 0.62, y - w * 0.31 - h - 2, 5, 6, rise + 4)
  roof(c, x - 1, y - h + 2, w + 4, d + 6, rise, p)
}

function crownRoof(c: Brush, x: number, y: number, r: number, h: number) {
  const step = Math.ceil(h / 4)
  for (let i = 0; i < step; i++) {
    const f = i / step,
      g = (i + 1) / step
    const a = r * (1 - f),
      b = r * (1 - g),
      u = y - f * h,
      v = y - g * h
    for (let j = 0; j < 4; j++) {
      const t = j / 2 - 1
      poly(
        c,
        [blue[3], blue[1], blue[4], blue[2]][j],
        x + a * t,
        u + a * (1 - Math.abs(t)) * 0.42,
        x + a * (t + 0.5),
        u + a * (1 - Math.abs(t + 0.5)) * 0.42,
        x + b * (t + 0.5),
        v + b * (1 - Math.abs(t + 0.5)) * 0.42 - 0.6,
        x + b * t,
        v + b * (1 - Math.abs(t)) * 0.42 - 0.6
      )
    }
    line(c, '#13274275', 0.85, x - a, u, x, u + a * 0.42, x + a, u)
  }
  line(c, '#a5e0dc', 1.25, x - r, y, x, y - h)
  line(c, '#5589ac', 1, x, y + r * 0.42, x, y - h)
  line(c, '#402e31', 2, x, y - h + 1, x, y - h - 8)
  oval(c, '#ffe095', x, y - h - 5, 2.1, 2.5)
}
function tower(c: Brush, x: number, y: number, r: number, h: number, spire = 0) {
  shadow(c, x + 6, y, r * 1.7, r * 0.75)
  const top = y - h
  const grad = c.createLinearGradient(x - r, 0, x + r, 0)
  ;['#b49470', '#fff0c8', '#f4e1b5', '#c6ab86', '#8f7764', '#67545a'].forEach((a, i) =>
    grad.addColorStop(i / 5, a)
  )
  rect(c, grad, x - r, top, 2 * r, h)
  oval(c, grad, x, y, r, 0.42 * r)
  for (let j = 4; j < h; j += 5) {
    for (let i = -r + 2 + (j % 2) * 3; i < r - 5; i += 6)
      rect(c, '#7c59451e', x + i, top + j + 3 * (1 - Math.abs(i / r)), 5, 3)
  }
  for (const t of [y - 4, top + 7, top + 3]) {
    line(c, '#6c5347', 2, x - r - 1, t, x - r * 0.55, t + 3, x + r * 0.45, t + 3, x + r + 1, t)
    line(c, '#f3dbac', 1.4, x - r - 1, t - 1, x - r * 0.55, t + 2, x + r * 0.45, t + 2, x + r + 1, t - 1)
  }
  if (h > 26) {
    arch(c, x - 3, top + 22, 3.8, 9)
    rect(c, '#3c3131', x + r * 0.62, top + 11, 2, 8)
  }
  oval(c, '#665143', x, top, r + 1, r * 0.48)
  if (spire) crownRoof(c, x, top - 1, r + 5, spire)
  else {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2
      box(c, x + r * Math.cos(a), top + r * 0.4 * Math.sin(a), 3.7, 3.7, 5)
    }
  }
}
function banner(c: Brush, x: number, y: number, w: number, h: number) {
  poly(c, '#173568', x - w / 2, y, x + w / 2, y, x + w / 2, y + h * 0.8, x, y + h, x - w / 2, y + h * 0.8)
  line(
    c,
    '#ffd47d',
    1.3,
    x - w / 2 + 1,
    y,
    x - w / 2 + 1,
    y + h * 0.8,
    x,
    y + h - 1,
    x + w / 2 - 1,
    y + h * 0.8,
    x + w / 2 - 1,
    y
  )
  poly(c, '#ffd77c', x, y + 3, x + w * 0.24, y + h * 0.44, x, y + h * 0.72, x - w * 0.24, y + h * 0.44)
}
function wall(c: Brush, x: number, y: number, side: number, w: number, h: number, gate = false) {
  face(c, x, y, side, () => {
    rect(c, side < 0 ? stone[0] : stone[1], 0, -h, w, h)
    masonry(c, w, h, side < 0)
    rect(c, '#594940', 0, -5, w, 5)
    rect(c, '#ead2a2', 0, -6, w, 2)
    rect(c, '#795a46', 0, -h, w, 4)
    rect(c, '#ead2a2', 0, -h + 2, w, 1)
    for (let i = 0; i < w - 3; i += 8) {
      rect(c, side < 0 ? '#ead9b4' : '#c3ab8b', i, -h - 5, 5, 6)
      rect(c, '#fff5ce', i, -h - 5, 5, 1.4)
      rect(c, '#705a4c', i + 4, -h - 4, 1.5, 5)
    }
    for (let i = 12; i < w; i += 23) rect(c, '#4d3d37', i, -h + 9, 2, 6)
    if (gate) arch(c, w * 0.48, 0, 20, 24, true)
  })
}
function castle(c: Brush, level: number) {
  shadow(c, 22, 10, 160, 79)
  poly(c, '#172a2652', -103, 14, 0, -46, 119, -12, 158, 11, 45, 79, 6, 64)
  for (let i = 0; i < 4; i++)
    diamond(c, ['#665744', '#978062', '#e2cda5', '#baa47e'][i], 0, 6 - i * 2, 126 - 2 * i)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) plant(c, 'fir', side * (69 - i * 17), -25 - i * 8, 0.74 + i * 0.05, i)
    plant(c, 'oak', side * 116, 1, 0.55, 0)
  }
  wall(c, -103, 0, 1, 103, 23)
  wall(c, 103, 0, -1, 103, 23)
  tower(c, -94, 0, 13, 48, 31)
  tower(c, 98, 1, 12, 53, 35)
  house(c, -46, 2, 36, 28, 30, blue)
  house(c, 64, 5, 27, 25, 32, blue)
  tower(c, -37, -11, 15, 93, 42)
  tower(c, 42, -19, 14, 91, 36)
  box(c, 0, 20, 47, 45, 85)
  for (const s of [-1, 1])
    face(c, 0, 20, s, () => {
      for (const y of [-27, -54, -79]) {
        rect(c, '#84604c', 0, y, 45, 3)
        rect(c, cream, 0, y, 45, 1.6)
        for (let j = 9; j <= 40; j += 13) arch(c, j, y + 20, 5, 13)
      }
    })
  roof(c, -1, -64, 51, 50, 31, blue)
  tower(c, 1, -57, 19, 80, 48)
  banner(c, 0, -105, 13, 26)
  tower(c, -49, 12, 12, 63, 29)
  tower(c, 51, 11, 13, 64, 31)
  house(c, 0, 44, 32, 30, 31, blue)
  wall(c, 0, 59, -1, 101, 31, true)
  wall(c, 0, 59, 1, 101, 31)
  for (const x of [-65, -32]) tower(c, x, 61 + x * 0.5, 9, 39, 19)
  for (const x of [37, 73]) tower(c, x, 59 - x * 0.5, 9, 36, level >= 2 ? 17 : 0)
  tower(c, 2, 60, 15, 51, 30)
  banner(c, 1, 29, 11, 24)
  banner(c, 56, 4, 10, 18)
  for (let i = 0; i < 10; i++) {
    const x = 38 + i * 8,
      y = 67 - x * 0.5
    plant(c, 'oak', x, y, 0.18 + (i % 3) * 0.06, i % 3)
    if (i > 4) plant(c, 'oak', -x, y, 0.29, i % 3)
  }
  if (level >= 3) {
    banner(c, -93, -24, 9, 18)
    banner(c, 97, -24, 9, 18)
  }
}

function crates(c: Brush, x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const u = x + i * 10,
      v = y - i * 5
    shadow(c, u, v, 13, 5)
    box(c, u, v, 9, 9, 10, wood)
    line(c, '#f4b864', 1, u - 8, v - 13, u - 1, v - 1, u - 1, v - 10, u - 9, v - 5)
    line(c, timber, 1.3, u, v, u + 9, v - 4, u + 9, v - 14)
  }
}
function field(c: Brush, x: number, y: number, n: number) {
  const rand = random(743)
  for (let j = 0; j < n; j++) {
    const u = x - j * 4,
      v = y + j * 2
    line(c, '#965828', 4, u, v, u + 34, v + 17)
    for (let i = 0; i < 34; i += 0.8) {
      const h = 3 + rand() * 5
      line(c, rand() > 0.5 ? '#ffcd51' : '#e89732', 1.4, u + i, v + i / 2 - 1, u + i + 1, v + i / 2 - h)
      oval(c, '#fff093', u + i + 1, v + i / 2 - h, 0.85, 1.35)
    }
  }
}
function farm(c: Brush) {
  field(c, -5, -26, 14)
  house(c, 31, 9, 30, 20, 19)
  field(c, -5, 2, 8)
  tower(c, -22, 4, 13, 47, 19)
  arch(c, -25, 4, 7, 12, true)
  fence(c, -51, 9, 5, 1)
}
function logs(c: Brush, x: number, y: number, rows: number) {
  shadow(c, x + 6, y - 2, 24, 10)
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < rows - r; k++) {
      const u = x + r * 3 + k * 6,
        v = y - r * 5 - k * 3
      line(c, timber, 6, u - 15, v - 7.5, u, v)
      line(c, '#bd7940', 1.6, u - 15, v - 9, u, v - 1.6)
      oval(c, '#f3c27b', u, v, 3, 3)
      oval(c, wood[1], u, v, 1.6, 1.6)
    }
}
function crane(c: Brush, x: number, y: number) {
  line(c, timber, 5, x, y, x, y - 50)
  line(c, amber, 1.4, x - 2, y, x - 2, y - 50)
  line(c, timber, 3, x, y - 9, x - 26, y - 25, x + 10, y - 34)
  line(c, '#563c29', 1, x - 26, y - 25, x, y - 50, x + 10, y - 34)
  line(c, '#46312a', 1, x - 24, y - 25, x - 24, y - 7)
  box(c, x - 24, y - 3, 6, 6, 5)
  oval(c, '#63442a', x, y - 32, 6, 6)
  oval(c, '#d09543', x, y - 32, 4, 4)
  oval(c, '#754226', x, y - 32, 2, 2)
}
function pit(c: Brush, iron: boolean) {
  const rand = random(128)
  const p = iron ? ['#8d7b6a', '#514946', '#393537'] : ['#ece1be', '#b1a68d', '#7c7568']
  for (let i = 0; i < 26; i++) {
    const x = rand() * 65 - 37,
      y = -18 + i * 0.9,
      h = (19 + rand() * 26) * (1 - Math.abs(x) / 52)
    poly(c, p[2], x - 16, y, x - 4, y - h, x + 7, y - h * 0.85, x + 16, y - 2, x + 7, y + 6)
    poly(c, p[1], x - 16, y, x - 4, y - h, x + 7, y - h * 0.85, x + 2, y - 2)
    poly(c, p[0], x - 16, y, x - 4, y - h, x + 7, y - h * 0.85, x - 5, y - h * 0.56)
  }
  if (iron) {
    arch(c, -10, 11, 20, 22)
    line(c, timber, 4, -23, 10, -23, -10, 3, -10, 3, 10)
    for (let j = 0; j < 6; j++) line(c, wood[1], 2, -17 + j * 5, 12 + j * 2.5, -4 + j * 5, 6 + j * 2.5)
    for (const x of [-15, -6]) line(c, '#474244', 2, x, 11 - (x + 15) * 0.5, x + 29, 25.5 - (x + 15) * 0.5)
    crates(c, 32, 14, 2)
  } else {
    for (let i = 0; i < 4; i++) box(c, 1 - i * 10, 26 - i * 5, 9, 10, 9)
    box(c, 0, 16, 10, 9, 9)
  }
  crane(c, 31, -1)
}
function tent(c: Brush, x: number, y: number, p: string[]) {
  box(c, x, y, 23, 20, 7, wood)
  for (const a of [-20, 0, 17]) rect(c, timber, x + a, y - 20 - Math.abs(a) * 0.5, 2, 21)
  for (let i = 0; i < 6; i++) {
    const u = x - i * 4,
      v = y - 17 - i * 2
    const light = i % 2 === 1
    poly(c, light ? cream : p[1], u - 4, v - 2, u, v, u + 10, v - 16, u + 6, v - 18)
    poly(c, light ? '#dcc394' : p[2], u + 10, v - 16, u + 20, v - 10, u + 16, v - 12, u + 6, v - 18)
    oval(c, light ? cream : p[1], u - 2, v - 1, 2.4, 3.8)
  }
  for (let i = 0; i < 5; i++) oval(c, i % 2 ? '#ffda40' : '#a2bb35', x - 4 * i, y - 9 - i * 2, 2, 2.3)
}
function fence(c: Brush, x: number, y: number, n: number, side: number) {
  for (const a of [-8, -4]) {
    line(c, '#65432e', 2.5, x, y + a, x + side * n * 9, y + a + n * 4.5)
    line(c, '#efc581', 0.8, x, y + a - 1, x + side * n * 9, y + a + n * 4.5 - 1)
  }
  for (let j = 0; j <= n; j++) {
    const u = x + side * j * 9,
      v = y + 4.5 * j
    rect(c, '#5d4030', u - 1.2, v - 11, 2.4, 11)
    rect(c, '#c68648', u - 1.4, v - 11, 1.3, 10)
    oval(c, '#fada9a', u, v - 11, 1.5, 0.9)
  }
}

function yard(c: Brush, kind: Sprite) {
  const r = random(kind.length * 78)
  const field = kind === 'farm',
    stone = kind === 'quarry' || kind === 'mine'
  const color = stone ? '#99866c' : field ? '#a69839' : '#b59262'
  diamond(c, color, 0, 0, 65)
  for (let i = 0; i < 120; i++) {
    const x = r() * 130 - 65,
      y = (65 - Math.abs(x)) * (i % 2 ? 0.5 : -0.5)
    oval(c, color, x, y, 3 + r() * 8, 1 + r() * 4)
  }
  for (let i = 0; i < 190; i++) {
    const x = r() * 64 - 32,
      y = r() * 64 - 32
    oval(c, i % 2 ? '#fce5abc0' : '#51322255', x - y, (x + y) / 2, r() * 1.7 + 0.3, 0.83)
  }
  if (field || kind === 'warehouse') fence(c, -52, -5, 4, 1)
  if (stone) {
    plant(c, 'fir', -39, -7, 0.42, 1)
    plant(c, 'fir', -49, -1, 0.29, 0)
    plant(c, 'crag', -44, 8, 0.27, 2)
  } else if (kind === 'sawmill') {
    plant(c, 'fir', -38, -7, 0.56, 1)
    plant(c, 'fir', -53, -1, 0.42, 0)
    plant(c, 'fir', 25, -14, 0.56, 2)
  } else {
    plant(c, 'oak', 37, -10, 0.47, 0)
    plant(c, 'oak', 48, -4, 0.32, 1)
  }
}
function garden(c: Brush, kind: Sprite) {
  const r = random(kind.length * 135)
  if (kind === 'market') fence(c, -62, 0, 3, 1)
  if (kind === 'sawmill') fence(c, -57, 2, 5, 1)
  if (kind === 'farm') fence(c, 57, 1, 6, -1)
  for (let i = 0; i < 11; i++) {
    const x = (i % 2 ? -1 : 1) * (r() * 28 + 34)
    const y = (71 - Math.abs(x)) * 0.5
    plant(c, 'oak', x, y, r() * 0.12 + 0.1, i % 3)
    for (let j = 0; j < 7; j++) oval(c, j % 3 ? '#ffc746' : '#fffed4', x + r() * 12 - 6, y + r() * 5, 1, 0.75)
  }
}
function works(c: Brush) {
  diamond(c, '#997759', 0, 2, 66)
  diamond(c, '#cbab76', 0, -2, 61)
  box(c, -3, 14, 31, 29, 8)
  for (const side of [-1, 1])
    face(c, 0, 22, side, () => {
      for (let x = 0; x <= 42; x += 14) rect(c, timber, x, -28, 3, 28)
      for (const y of [-20, -10]) rect(c, amber, 0, y, 44, 3)
      line(c, timber, 1.6, 0, -26, 42, -2)
    })
  logs(c, 28, 21, 3)
  crane(c, 20, -7)
}
export type Sprite = Kind | 'works' | 'fort' | 'spire'
export function structure(kind: Sprite, level: number) {
  const large = kind === 'castle'
  const w = large ? 352 : 184,
    h = large ? 316 : 164
  const c = surface(w * 2, h * 2)
  c.scale(2, 2)
  c.translate(w / 2, h - (large ? 94 : 51))
  c.lineJoin = 'round'
  if (large) castle(c, level)
  else {
    shadow(c, 9, 5, 75, 34)
    if (kind !== 'works') {
      yard(c, kind)
    }
    switch (kind) {
      case 'farm':
        farm(c)
        break
      case 'sawmill':
        house(c, 9, 12, 39, 30, 24)
        logs(c, -37, 4, 3)
        logs(c, 11, 28, 4)
        logs(c, 47, 7, 3)
        break
      case 'mine':
        pit(c, true)
        break
      case 'quarry':
        pit(c, false)
        break
      case 'warehouse':
        house(c, 23, 1, 45, 29, 27, slate)
        house(c, -8, 14, 31, 20, 20, slate)
        crates(c, 9, 25, 4)
        crates(c, 9, 15, 2)
        break
      case 'market':
        tent(c, 0, -8, red)
        tent(c, -28, 11, blue)
        tent(c, 27, 11, red)
        tent(c, 0, 26, red)
        crates(c, 44, 7, 2)
        break
      case 'works':
        works(c)
        break
      case 'fort':
        box(c, 0, 22, 39, 41, 38)
        for (const x of [-37, 37]) tower(c, x, 4, 11, 51)
        tower(c, 0, -12, 14, 56)
        arch(c, -12, 16, 13, 21, true)
        break
      case 'spire':
        for (let i = 0; i < 4; i++) box(c, 0, 21 - 8 * i, 41 - 7 * i, 41 - 7 * i, 7)
        tower(c, 0, -9, 12, 51, 32)
        break
    }
    if (kind !== 'works') garden(c, kind)
    if (level > 1) {
      rect(c, timber, 43, -35, 2, 40)
      banner(c, 44, -34, 12, 20)
      if (level > 2) crates(c, -22, 21, 2)
    }
  }
  return c.canvas
}
export function flag(c: Brush, x: number, y: number, phase: number) {
  line(c, '#513830', 2, x, y, x, y - 30)
  oval(c, '#ffdb68', x, y - 30, 2, 2)
  const wave = Math.sin(phase) * 3
  poly(
    c,
    '#153e79',
    x,
    y - 28,
    x + 13,
    y - 29 + wave,
    x + 32,
    y - 26,
    x + 24,
    y - 19 + wave,
    x + 31,
    y - 13,
    x + 12,
    y - 15 + wave,
    x,
    y - 13
  )
  poly(c, '#3f89cb', x, y - 28, x + 13, y - 29 + wave, x + 10, y - 16 + wave, x, y - 13)
  line(c, '#f7cf71', 1.6, x, y - 28, x + 13, y - 29 + wave, x + 32, y - 26)
  diamond(c, '#ffecaf', x + 11, y - 22 + wave, 5)
}
export function sails(c: Brush) {
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    line(c, '#572f1a', 2, 0, 0, 33, 0)
    poly(c, '#ffedbc', 9, 0, 32, 0, 32, 7, 10, 5)
    line(c, '#996039', 1.1, 10, 0, 10, 5, 32, 7, 32, 0)
    for (let x = 14; x < 32; x += 5) line(c, '#a17448', 0.65, x, 0, x, 6)
  }
  oval(c, timber, 0, 0, 4, 4)
  oval(c, amber, -1, -1, 2, 2)
}
export function drawStructure(c: Brush, image: Surface, large: boolean, x: number, y: number, z = 1) {
  at(c, x, y, z, () =>
    c.drawImage(
      image,
      -image.width / 4,
      -image.height / 2 + (large ? 94 : 51),
      image.width / 2,
      image.height / 2
    )
  )
}
