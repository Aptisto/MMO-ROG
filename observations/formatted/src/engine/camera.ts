import type { Point } from '../sim/model.ts'

export const radius = 128,
  dx = 42,
  dy = 21
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
export const project = ({ x, y }: Point): Point => ({ x: (x - y) * dx, y: (x + y) * dy })
export const unproject = ({ x, y }: Point): Point => ({ x: (x / dx + y / dy) / 2, y: (y / dy - x / dx) / 2 })

export class Camera {
  center = { x: 0, y: 0 }
  z = 1
  width = 0
  height = 0
  get homeZoom() {
    return clamp(Math.min(this.width / 1340, this.height / 792), 0.47, 1.35)
  }
  get middle() {
    return { x: this.width / 2, y: this.height / 2 }
  }
  resize(w: number, h: number) {
    const home = !this.width || Math.abs(this.z - this.homeZoom) < 0.001
    this.width = w
    this.height = h
    if (home) this.z = this.homeZoom
  }
  world(p: Point): Point {
    return {
      x: (p.x - this.width / 2) / this.z + this.center.x,
      y: (p.y - this.height / 2) / this.z + this.center.y,
    }
  }
  screen(p: Point): Point {
    return {
      x: (p.x - this.center.x) * this.z + this.width / 2,
      y: (p.y - this.center.y) * this.z + this.height / 2,
    }
  }
  focus(p: Point) {
    const t = unproject(p)
    this.center = project({ x: clamp(t.x, -radius, radius), y: clamp(t.y, -radius, radius) })
  }
  pan(x: number, y: number) {
    this.focus({ x: this.center.x - x / this.z, y: this.center.y - y / this.z })
  }
  zoomAt(p: Point, next: number) {
    const anchor = this.world(p)
    this.z = clamp(next, 0.15, 2.1)
    const after = this.screen(anchor)
    this.pan(p.x - after.x, p.y - after.y)
  }
}
