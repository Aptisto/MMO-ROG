import type { Resource } from '../sim/model.ts'

// All shapes use a single coordinate system. No external icon fonts.
const glyphs = {
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  next: 'm9 5 7 7-7 7',
  back: 'm15 5-7 7 7 7',
  down: 'm6 9 6 6 6-6',
  check: 'm4 12 5 5L20 6',
  clock: 'M12 3a9 9 0 1 1-.01 0M12 7v5l3 2',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 0 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  gear: 'm10 3 .6-1h2.8l.6 2 2.2 1 2.2-.7 1.9 2-.8 2.2 1 2.1 2 .7v2.5l-2 .7-1 2.1.8 2.1-2 2-2.2-.8-2.1.9-.7 2H10l-.6-2-2-.9-2.3.8-2-2 .9-2.2-.9-2-2-.7v-2.7l2-.5 1-2.2-.9-2.1 2-2.1 2.3.8L10 4z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  book: 'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9h3M5 13h3M16 9h3M16 13h3',
  world: 'm2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3z M8 3v15M16 6v15M4 13l2-2m4-1 4 4m4-2 2-3',
  home: 'M3 21V7l3-4 3 4v5h6V7l3-4 3 4v14H3ZM3 8h6M15 8h6M10 21v-4a2 2 0 1 1 4 0v4M12 10V2',
  hammer: 'm3 19 10-10 2 2L5 22zM8 6l5-4 7 7-4 4-3-4-3-2-6 1z M18 12l-2 2 2 2 4-4-2-2z',
  move: 'M2 12h20M12 2v20M5 9l-3 3 3 3m14-6 3 3-3 3M9 5l3-3 3 3M9 19l3 3 3-3',
  up: 'M12 20V4m-7 7 7-7 7 7',
  store: 'm2 9 10-6 10 6v12H2zM6 21V10h12v11M6 14h12M6 18h12',
  focus:
    'M12 1v5M12 18v5M1 12h5m12 0h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  flag: 'M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
}
export type Icon = keyof typeof glyphs
export function icon(name: Icon) {
  return `<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`
}
function art(body: string, cls = 'art') {
  return `<svg aria-hidden="true" class="${cls}" viewBox="0 0 48 48" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`
}
function coin(x: number, y: number) {
  return `<g transform="translate(${x} ${y})"><path d="M-13 0v5a13 6 0 0 0 26 0V0" fill="#b46b1f" stroke="#57361a" stroke-width="2"/><path d="M-7 1v8m5-7v8m4-7v7m5-7v6" stroke="#ffbf40" stroke-width="2"/><ellipse rx="13" ry="6" fill="#ffe57c" stroke="#a86416" stroke-width="1.8"/><ellipse rx="9" ry="3.5" fill="#f3ac29" stroke="#fff4b1"/><path d="M-4 0 0-2 4 0 0 2Z" fill="#fff9b5"/></g>`
}
function log(x: number, y: number) {
  return `<g transform="translate(${x} ${y}) rotate(-31)"><path d="M0-7h23q7 1 7 7t-7 7H0" fill="#955230" stroke="#482818" stroke-width="2"/><path d="M0-5h22M4-2h10" stroke="#e99542" stroke-width="2.6"/><path d="M5 3h7m3-2h11" stroke="#522c1b" stroke-width="2"/><ellipse rx="6" ry="7" stroke="#613324" stroke-width="1.6" fill="#f6c275"/><ellipse rx="3" ry="4" fill="none" stroke="#b86929" stroke-width="1.6"/></g>`
}
function ear(x: number, y: number, a: number) {
  return `<g transform="translate(${x} ${y}) rotate(${a})" stroke="#91531e"><path d="M0 0v32" stroke="#ffcd5c" stroke-width="2.5"/><path d="M0 8Q-6 5 0-2Q6 5 0 8" fill="#ffeb88"/>${[8, 14, 20].map((v) => `<path transform="translate(0 ${v})" d="M0 3Q-7 2-6-5Q0-3 0 3Q7 2 6-5Q0-3 0 3" fill="#ffd04d"/>`).join('')}</g>`
}
export const artResource: Record<Resource, string> = {
  food: art(
    ear(9, 12, -22) +
      ear(38, 9, 29) +
      ear(25, 4, 8) +
      '<path d="m15 31 13 3m-12 0 12 2" stroke="#ce5732" stroke-width="2.6"/>'
  ),
  gold: art(coin(17, 30) + coin(17, 24) + coin(17, 18) + coin(17, 12) + coin(31, 32) + coin(31, 26)),
  wood: art(log(10, 30) + log(23, 36) + log(13, 20)),
  stone: art(
    '<path fill="#667384" stroke="#363e49" stroke-width="2" d="m3 33 4-14 11-9 13 3 5 11 8 8-9 7-18 2z"/><path fill="#b3bfca" d="m4 33 4-13 11-9 11 3-8 13-7 12z"/><path fill="#e1e4dc" d="m8 20 11-9 11 3-15 6-11 13z"/><path fill="#8496a8" d="m18 39 5-13 7-12 4 9-6 3-2 11z"/><path fill="#a7b3bd" stroke="#414854" d="m21 39 5-12 11-4 8 10-6 8z"/><path fill="#e2ece9" d="m23 36 4-8 10-4-5 5z"/><path fill="#586474" d="m32 39 1-9 4-5 7 8-6 7z"/>'
  ),
  iron: art(
    [0, 1, 2]
      .map(
        (_, i) =>
          `<g transform="translate(${[2, 17, 8][i]} ${[20, 27, 11][i]})"><path d="M0 10 3 0 20-8 26-5 29 4 10 14Z" fill="#687f95" stroke="#2e3444" stroke-width="2"/><path d="M0 10 3 0 9 3 10 14Z" fill="#adc4d2"/><path d="M3 0 20-8 26-5 9 3Z" fill="#eff9ff"/><path d="m10 4 15-8" stroke="#bcdbe6" stroke-width="2"/></g>`
      )
      .join('')
  ),
}
export const crest = art(
  `<path d="M3 7 24 2l21 5v18q-3 13-21 21Q6 38 3 25Z" fill="#ab692c" stroke="#412d21" stroke-width="2"/>
<path d="M4 6 24 2l20 4v18Q40 38 24 44 8 38 4 24Z" fill="#25476e" stroke="#f6cf79" stroke-width="2"/>
<path fill="#31669a" d="M6 8 24 4v38Q6 32 6 23Z"/><path d="M8 10 24 6l16 4v13q-2 10-16 17Q9 32 8 23Z" fill="none" stroke="#d3a758"/>
<path fill="#ffdd89" stroke="#624021" stroke-width=".8" d="M12 31h24l-2-4v-9l2-2v-4h-3v2h-2v-2h-3v4l1 2v2h-3v-5l1-2V9h-2v2h-2V9h-2v4l1 2v5h-3v-2l1-2v-4h-3v2h-2v-2h-3v4l2 2v9Z"/><path d="M21 31v-4a3 3 0 0 1 6 0v4" fill="#263752"/><path d="M16 20v4m16-4v4" stroke="#34415b" stroke-width="2"/>`,
  'crest'
)
export const scroll = art(
  `<path d="M15 6h25q7 3 2 10h-8l-3 23H6Q1 39 4 31h5Z" fill="#b57636" stroke="#56371d" stroke-width="2"/><path d="M13 6h26q-5 0-6 12l-2 21H9q-5-1-4-7h5l2-22Z" fill="#f3d795" stroke="#97592c" stroke-width="1.5"/><path d="M8 32h19q-1 7 4 7H9q-6-1-4-7Z" fill="#d19851"/><path d="M17 13h12m-13 5h11m-12 5h9" stroke="#9e6737" stroke-width="2"/><path d="m31 31-4 13 5-2 3 3 3-14" fill="#b72d24" stroke="#671d1c"/><circle cx="34" cy="29" r="7" fill="#b53526" stroke="#76251d" stroke-width="2"/><circle cx="34" cy="29" r="4" fill="#e05a35" stroke="#eaa154"/>`
)
