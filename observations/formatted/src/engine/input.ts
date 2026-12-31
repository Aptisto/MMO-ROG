import type { Point } from '../sim/model.ts'
import type { Camera } from './camera.ts'

export function gestures(
  el: HTMLCanvasElement,
  cam: Camera,
  tap: (p: Point) => void,
  hover: (p?: Point) => void,
  change: () => void
) {
  const held = new Map<number, Point>()
  let start: Point = { x: 0, y: 0 },
    drag = false
  const get = (e: PointerEvent) => ({ x: e.clientX, y: e.clientY })
  function pinch() {
    const [a, b] = held.values()
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
  }
  el.onpointerdown = (e) => {
    if (e.button !== 0) return
    el.setPointerCapture(e.pointerId)
    held.set(e.pointerId, get(e))
    start = get(e)
    drag = held.size > 1
    hover()
  }
  el.onpointermove = (e) => {
    const past = held.get(e.pointerId),
      p = get(e)
    if (!past) {
      if (e.pointerType === 'mouse') hover(p)
      return
    }
    if (held.size >= 2) {
      const old = pinch()
      held.set(e.pointerId, p)
      const now = pinch()
      cam.pan(now.x - old.x, now.y - old.y)
      cam.zoomAt(now, (cam.z * now.d) / old.d)
    } else {
      if (!drag && Math.hypot(start.x - p.x, start.y - p.y) < 6) return
      el.style.cursor = 'grabbing'
      cam.pan(p.x - past.x, p.y - past.y)
      drag = true
      held.set(e.pointerId, p)
    }
    change()
  }
  el.onpointerup = (e) => {
    if (held.delete(e.pointerId) && !drag) tap(get(e))
    if (!held.size) el.style.cursor = ''
  }
  el.onpointercancel = el.onlostpointercapture = (e) => {
    held.delete(e.pointerId)
    el.style.cursor = ''
  }
  el.onpointerleave = () => hover()
  el.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? cam.height : 1)
      cam.zoomAt(
        { x: e.clientX, y: e.clientY },
        cam.z * Math.exp(-Math.max(-450, Math.min(450, delta)) * 0.00165)
      )
      change()
    },
    { passive: false }
  )
}

// Chromium can consume the compatibility click immediately after a map fling.
// Fixed camera controls have no scrolling gesture. Use the completed touch there,
// retaining native clicks for mouse, keyboard and accessibility activation.
export function cameraButtons(root: HTMLElement) {
  let touch: { id: number; button: HTMLButtonElement; x: number; y: number } | undefined
  let handled: HTMLButtonElement | undefined
  root.addEventListener('pointerdown', (e) => {
    handled = undefined
    const button = (e.target as Element).closest('button')
    touch =
      e.pointerType === 'touch' && e.isPrimary && button
        ? { button, id: e.pointerId, x: e.clientX, y: e.clientY }
        : undefined
  })
  root.addEventListener('pointercancel', () => (touch = undefined))
  root.addEventListener('pointerup', (e) => {
    const start = touch
    touch = undefined
    if (!start || e.pointerId !== start.id || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10)
      return
    handled = start.button
    start.button.click()
  })
  root.addEventListener('click', (e) => {
    if (handled && e.detail > 0 && handled.contains(e.target as Node)) {
      e.stopPropagation()
      handled = undefined
    }
  })
}
