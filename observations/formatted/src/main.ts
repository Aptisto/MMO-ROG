import type { Action, Placeable, Point, Kind, Resource } from './sim/model.ts'
import { advance, execute, fresh, placement, requirement, quote } from './sim/game.ts'
import { capacity, rates, resources, rules } from './sim/balance.ts'
import { loadGame, saveGame, slots, encode, decode } from './storage.ts'
import { t } from './text/index.ts'
import { project, unproject, clamp } from './engine/camera.ts'
import { View, visibleBuildings } from './engine/view.ts'
import { gestures, cameraButtons } from './engine/input.ts'
import type { Site } from './world.ts'
import { btn, get, mount } from './ui/hud.ts'
import { goals, eta, qty, panelHTML, type Panel } from './ui/panels.ts'

mount()
cameraButtons(get('controls'))
const field = get<HTMLCanvasElement>('field'),
  panel = get('panel')
const view = new View(get('ground'), field, get('mini'))
const cam = view.camera
let game = fresh(),
  generation = 0,
  writable = true,
  stale = false,
  active: Panel | undefined,
  site: Site | undefined
let timer = 0,
  lastSave = performance.now(),
  lastTick = Math.floor(lastSave),
  lastUI = -500
let pausedAt = 0,
  lastFrame = 0,
  flight: { from: Point; to: Point; begin: number; z: number; zoom: number } | undefined
let plannedSpot: Point | undefined, backup: string | undefined
const keys = new Set<string>()
function notify(message: string) {
  const box = get('toast')
  box.textContent = message
  box.hidden = false
  clearTimeout(timer)
  timer = window.setTimeout(() => (box.hidden = true), 3200)
}
function warn(error: unknown) {
  writable = false
  const cause = error instanceof Error ? error.message : ''
  stale = cause === 'stale'
  const warning = get('warning')
  warning.hidden = false
  warning.innerHTML =
    cause === 'future'
      ? t.moreRecent
      : stale
        ? t.stale + btn('reload', t.reload, 'next', 'square')
        : cause === 'damaged'
          ? t.damaged
          : t.noSave
}
function persist() {
  if (!writable) return
  try {
    generation = saveGame(localStorage, game, Date.now(), generation)
    lastSave = performance.now()
  } catch (e) {
    warn(e)
  }
}
function open(name?: Panel) {
  const same = name === active,
    old = get('body')?.scrollTop ?? 0
  active = name
  backup = undefined
  if (!same) get('toast').hidden = true
  if (name !== 'detail') view.selected = undefined
  if (!name) {
    panel.hidden = true
    panel.innerHTML = ''
  } else {
    panel.innerHTML = panelHTML(name, game, view, site)
    panel.hidden = false
    if (same) get('body').scrollTop = old
  }
  document.body.classList.toggle('hasPanel', !!name)
  if (!same && name) get('body').scrollTop = 0
}
function refresh() {
  const c = game.city,
    cap = capacity(c),
    hour = rates(c)
  get('name').textContent = c.name
  get('level').textContent = t.castleLevel(c.buildings[0].level)
  for (const k of resources) {
    get('res-' + k).textContent = t.number(c.stock[k])
    get('rate-' + k).textContent = t.hourly(hour[k])
    get('res-' + k).classList.toggle('max', c.stock[k] === cap)
    if (active === 'economy') {
      get<HTMLProgressElement>('capacity-' + k).value = c.stock[k]
      get('total-' + k).textContent = t.number(c.stock[k]) + ' / ' + t.number(cap)
      get('limit-' + k).textContent = c.stock[k] === cap ? t.storageFull : ''
    }
  }
  if (active === 'build' || active === 'detail') {
    const enough = [...panel.querySelectorAll<HTMLElement>('.low[data-res]')].some(
      (el) => c.stock[el.dataset.res as Resource] >= Number(el.dataset.price)
    )
    if (enough) open(active)
  }
  const task = goals(game).find((g) => !g.done)
  get('goal').textContent = task?.text ?? t.done
  const job = c.queue[0]
  get('work').hidden = !job
  get('count').textContent = c.queue.length + ' / ' + rules.queue
  if (job) {
    get('workText').textContent = t.buildings[job.target.kind] + ' · ' + eta(game, job)
    get('progress').style.width = (100 * (game.elapsed - job.start)) / (job.end - job.start) + '%'
  }
  for (const el of panel.querySelectorAll<HTMLElement>('[data-end]'))
    el.textContent = t.time((Number(el.dataset.end) - game.elapsed) / 1000)
  for (const el of panel.querySelectorAll<HTMLProgressElement>('[data-start]'))
    el.value = Math.max(0, game.elapsed - Number(el.dataset.start))
}
function tick() {
  const now = Math.floor(performance.now())
  const n = game.city.queue.length
  if (!stale && !pausedAt) advance(game, Math.max(0, now - lastTick))
  lastTick = now
  if (n !== game.city.queue.length) {
    const event = game.events.at(-1)!
    notify(t.ready + ' · ' + t.buildings[event.kind])
    if (active && active !== 'city' && active !== 'settings') open(active)
    persist()
  }
  if (writable && now - lastSave >= 12000) persist()
  if (now - lastUI >= 250) {
    refresh()
    if (view.plan) updatePlan()
    lastUI = now
  }
}
function send(action: Action) {
  if (stale) {
    notify(t.stale)
    return false
  }
  tick()
  const res = execute(game, { protocol: 1, cityId: 'capital', seq: game.revision + 1, action })
  if (!res.ok) {
    notify(t.failure[res.reason])
    return false
  }
  persist()
  refresh()
  return true
}
function travel(to: Point, zoom = cam.z) {
  if (view.reduced) {
    cam.focus(to)
    cam.z = zoom
    flight = undefined
    return
  }
  flight = { from: cam.center, to, begin: performance.now(), z: cam.z, zoom }
}
function endPlan() {
  view.plan = undefined
  plannedSpot = undefined
  get('place').hidden = true
  document.body.classList.remove('planning')
}
function home() {
  endPlan()
  open()
  travel({ x: 0, y: 0 }, cam.homeZoom)
}
function detail(id: number) {
  const b = visibleBuildings(game.city).find((o) => o.id === id)
  if (!b) return
  view.selected = id
  open('detail')
  const p = project(b)
  const zoom = Math.max(cam.z, cam.homeZoom)
  travel({ x: p.x + (panel.offsetWidth + 16) / 2 / zoom, y: p.y - (b.kind === 'castle' ? 54 : 24) }, zoom)
}
function updatePlan() {
  const p = view.plan!
  const err = placement(game.city, p.x, p.y, p.id) ?? (p.id ? undefined : requirement(game.city, p.kind, 1))
  get('planTitle').textContent = t.buildings[p.kind] + ' · ' + p.x + ', ' + p.y
  get('reason').textContent = err ? t.failure[err] : t.placement
  get('reason').classList.toggle('low', !!err)
  const button = get<HTMLButtonElement>('commit')
  button.disabled = !!err
  button.textContent = p.id ? t.move : game.city.queue.length ? t.add : t.confirm
}
function plan(kind: Placeable, id?: number) {
  const b = game.city.buildings.find((o) => o.id === id)
  let p = plannedSpot ?? (b ? { x: b.x, y: b.y } : { x: 5, y: -3 })
  if (!plannedSpot && !b && placement(game.city, p.x, p.y)) {
    const free = []
    for (let i = 7; i >= -7; i--)
      for (let j = -7; j <= 7; j++) if (!placement(game.city, i, j)) free.push({ x: i, y: j })
    if (!free.length) {
      notify(t.noRoom)
      return
    }
    p = free.sort(
      (a, b) => Math.max(Math.abs(a.x), Math.abs(a.y)) - Math.max(Math.abs(b.x), Math.abs(b.y))
    )[0]
  }
  open()
  view.plan = { kind, id, x: p.x, y: p.y }
  get('planCost').innerHTML = id ? '' : qty(quote(kind, 1).cost)
  document.body.classList.add('planning')
  get('place').hidden = false
  updatePlan()
  travel({ x: 0, y: 0 }, cam.homeZoom)
}
function confirm() {
  const p = view.plan
  if (!p || get<HTMLButtonElement>('commit').disabled) return
  const { kind, id, x, y } = p
  if (send(id ? { type: 'move', id, x, y } : { type: 'build', kind, x, y })) {
    endPlan()
    notify(id ? t.moveDone : t.history.queued + ' · ' + t.buildings[kind])
  }
}
function tap(p: Point) {
  flight = undefined
  const tile = unproject(cam.world(p))
  const x = Math.round(tile.x),
    y = Math.round(tile.y)
  if (view.plan) {
    Object.assign(view.plan, { x, y })
    updatePlan()
    return
  }
  plannedSpot = undefined
  const hit = view.pick(p)
  if (hit?.kind === 'building') detail(hit.value.id)
  else if (hit?.kind === 'site') {
    site = hit.value
    open('site')
  } else if (active) open()
  else if (!placement(game.city, x, y)) {
    plannedSpot = { x, y }
    open('build')
  } else travel(project({ x, y }), Math.min(1.7, cam.z * 1.35))
}
gestures(
  field,
  cam,
  tap,
  (p) => {
    const hit = p ? view.pick(p) : undefined
    field.style.cursor = hit ? 'pointer' : 'grab'
    view.hover = hit?.kind === 'building' ? hit.value.id : undefined
  },
  () => (flight = undefined)
)
function zoom(value: number) {
  flight = undefined
  cam.zoomAt(cam.middle, cam.z * value)
}
function goal(kind: Kind) {
  const b = visibleBuildings(game.city).find((o) => o.kind === kind)
  if (b) detail(b.id)
  else if (kind !== 'castle') plan(kind)
}
function exportGame() {
  tick()
  const file = new Blob([encode(game, Date.now())], { type: 'application/json' })
  const link = document.createElement('a')
  link.download = 'medieval-' + new Date().toISOString().slice(0, 10) + '.json'
  link.href = URL.createObjectURL(file)
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}
document.addEventListener('change', async (e) => {
  const input = e.target
  if (!(input instanceof HTMLInputElement) || input.id !== 'upload') return
  const file = input.files?.[0]
  if (!file) return
  input.value = ''
  if (file.size > 131072) return notify(t.badFile)
  try {
    const raw = await file.text()
    if (!input.isConnected) return
    const imported = decode(raw, Date.now()).game.city
    backup = raw
    get('body').innerHTML = `<h3>${t.confirmLoad}</h3>
      <p class="line"><b id="newName"></b>${t.castleLevel(imported.buildings[0].level)}</p>
      <p>${t.importInfo}</p>
      <button class="wide" data-act="restore-no">${t.cancel}</button>
      <button class="wide primary" data-act="restore-yes">${t.restore}</button>`
    get('newName').textContent = imported.name
    get('body').scrollTop = 0
  } catch {
    notify(t.badFile)
  }
})
function restore() {
  if (!backup || !writable) return
  const now = Date.now()
  const next = decode(backup, now).game
  try {
    generation = saveGame(localStorage, next, now, generation)
  } catch (e) {
    warn(e)
    return
  }
  game = next
  lastTick = Math.floor(performance.now())
  lastSave = lastTick
  home()
  refresh()
  notify(t.recovered)
}
document.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLButtonElement>('button[data-act]')
  if (!button) return
  const { act, kind } = button.dataset,
    id = Number(button.dataset.id)
  if (act !== 'plan') plannedSpot = undefined
  switch (act) {
    case 'cancel':
      endPlan()
      break
    case 'confirm':
      confirm()
      break
    case 'close':
      open()
      break
    case 'home':
      home()
      break
    case 'plus':
      zoom(1.24)
      break
    case 'minus':
      zoom(1 / 1.24)
      break
    case 'world':
      if (cam.z < 0.4) home()
      else {
        open()
        travel({ x: 0, y: 0 }, 0.22)
      }
      break
    case 'detail':
      detail(id)
      break
    case 'goal':
      goal(kind as Kind)
      break
    case 'plan':
      plan(kind as Placeable)
      break
    case 'move': {
      const b = game.city.buildings.find((o) => o.id === id)
      if (b && b.kind !== 'castle') plan(b.kind, id)
      break
    }
    case 'upgrade':
      if (send({ type: 'upgrade', id })) {
        open()
        notify(t.history.queued)
      } else open('detail')
      break
    case 'names':
    case 'motion':
      if (act === 'names') view.names = !view.names
      else view.reduced = !view.reduced
      try {
        localStorage.setItem(
          'medieval.preferences',
          JSON.stringify({ names: view.names, reduced: view.reduced })
        )
      } catch {
        notify(t.noSave)
      }
      open('settings')
      break
    case 'save':
      tick()
      persist()
      if (writable) notify(t.saved)
      break
    case 'export':
      exportGame()
      break
    case 'import':
      if (writable) get<HTMLInputElement>('upload').click()
      else notify(t.noSave)
      break
    case 'restore-no':
      open('settings')
      break
    case 'restore-yes':
      restore()
      break
    case 'screen':
      void (
        document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
      )
        .then(() => open('settings'))
        .catch(() => notify(t.fullBlocked))
      break
    case 'reload':
      location.reload()
      break
    case 'settings':
    case 'tasks':
    case 'economy':
    case 'build':
    case 'queue':
    case 'city':
    case 'journal':
      open(active === act ? undefined : act)
  }
})
get('mapframe').onclick = (e) => {
  const p = e.detail ? view.miniPoint(e.clientX, e.clientY) : { x: 0, y: 0 }
  open()
  travel(p)
}
document.onsubmit = (e) => {
  e.preventDefault()
  const name = get<HTMLInputElement>('cityName').value.trim()
  if (send({ type: 'rename', name })) {
    open()
    notify(t.history.renamed)
  }
}
const arrows: Record<string, Point> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowRight: { x: 1, y: 0 },
  KeyA: { x: -1, y: 0 },
  KeyW: { x: 0, y: -1 },
  KeyS: { x: 0, y: 1 },
  KeyD: { x: 1, y: 0 },
}
window.onkeydown = (e) => {
  if (e.code === 'Escape') {
    endPlan()
    open()
    return
  }
  if (e.target instanceof HTMLInputElement || e.ctrlKey || e.altKey || e.metaKey) return
  if (e.code in arrows) {
    e.preventDefault()
    const d = arrows[e.code]
    if (view.plan) {
      view.plan.x = clamp(view.plan.x + d.x, -7, 7)
      view.plan.y = clamp(view.plan.y + d.y, -7, 7)
      updatePlan()
    } else {
      keys.add(e.code)
      flight = undefined
    }
  } else if (e.key === '+' || e.key === '=') zoom(1.2)
  else if (e.key === '-') zoom(1 / 1.2)
  else if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
    e.preventDefault()
    home()
  } else if (e.key === 'Enter' && view.plan && !(e.target instanceof HTMLButtonElement)) confirm()
}
window.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => keys.clear()
window.onresize = () => {
  flight = undefined
  view.resize()
}
function verifyWriter() {
  if (!writable) return
  try {
    // Events queued by the page being replaced may arrive after a reload.
    if (loadGame(localStorage, Date.now()).generation !== generation) warn(Error('stale'))
  } catch (e) {
    warn(e)
  }
}
window.onstorage = (e) => {
  if (e.key === null || slots.includes(e.key)) verifyWriter()
}
function suspend() {
  if (pausedAt) return
  tick()
  persist()
  pausedAt = Date.now()
  keys.clear()
}
function resume() {
  if (pausedAt) {
    verifyWriter()
    lastTick = Math.floor(performance.now())
    if (!stale) advance(game, clamp(Date.now() - pausedAt, 0, rules.offlineMs))
    pausedAt = 0
    if (active && active !== 'city' && active !== 'settings') open(active)
    refresh()
    persist()
  }
}
window.addEventListener('pagehide', suspend)
window.addEventListener('pageshow', resume)
document.onvisibilitychange = () => (document.hidden ? suspend() : resume())
function frame(now: number) {
  if (!pausedAt) {
    if (flight) {
      const f = flight,
        q = clamp((now - f.begin) / 360, 0, 1),
        k = 1 - (1 - q) ** 3
      cam.focus({ x: f.from.x + (f.to.x - f.from.x) * k, y: f.from.y + (f.to.y - f.from.y) * k })
      cam.z = f.z + (f.zoom - f.z) * k
      if (q === 1) flight = undefined
    }
    const dt = Math.min(0.05, (now - lastFrame) / 1000)
    for (const key of keys) cam.pan(-arrows[key].x * dt * 510, -arrows[key].y * dt * 510)
    const coords = unproject(cam.center),
      world = cam.z < 0.4
    get('position').hidden = !!view.plan || (!world && Math.hypot(cam.center.x, cam.center.y) < 340)
    const label = 'X ' + Math.round(coords.x) + '  ·  Y ' + Math.round(coords.y)
    if (get('position').textContent !== label) get('position').textContent = label
    const mapName = world ? t.home : t.world
    const span = get('world').querySelector('span')!
    if (span.textContent !== mapName) span.textContent = mapName
    view.draw(game, now / 1000)
    lastFrame = now
  }
  requestAnimationFrame(frame)
}
try {
  const snapshot = loadGame(localStorage, Date.now())
  game = snapshot.game
  generation = snapshot.generation
  if (snapshot.recovered) notify(t.recovered)
  else if (snapshot.offline >= 60000) notify(t.offline + ' · ' + t.time(snapshot.offline / 1000))
  persist()
} catch (e) {
  warn(e)
}
view.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
try {
  const prefs = JSON.parse(localStorage.getItem('medieval.preferences') ?? '{}')
  view.names = prefs.names === true
  if (typeof prefs.reduced === 'boolean') view.reduced = prefs.reduced
} catch {
  /* Optional display preferences are independent of city data. */
}
refresh()
window.setInterval(() => {
  if (!pausedAt) tick()
}, 200)
requestAnimationFrame(frame)
