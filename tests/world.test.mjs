import test from 'node:test'
import assert from 'node:assert/strict'
import { project, unproject, Camera, radius } from '../src/engine/camera.ts'
import { features, terrain, query, hash } from '../src/world.ts'

test('isometric axes round-trip in all quadrants', () => {
  for (let i = -100; i <= 100; i += 5)
    for (let j = -100; j <= 100; j += 5) assert.deepEqual(unproject(project({ x: i, y: j })), { x: i, y: j })
})
test('mouse zoom preserves the exact land under the pointer, pan is bounded', () => {
  const cam = new Camera()
  cam.resize(1340, 820)
  const p = { x: 384, y: 273 }
  const land = cam.world(p)
  cam.zoomAt(p, cam.z * 1.72)
  const again = cam.screen(land)
  assert.ok(Math.hypot(p.x - again.x, p.y - again.y) < 1e-6)
  cam.pan(1e6, -1e6)
  const { x, y } = unproject(cam.center)
  assert.ok(Math.abs(x) <= radius && Math.abs(y) <= radius)
})
test('indexed map queries agree with a linear scan', () => {
  assert.ok(features.length > 200)
  for (let i = -30; i < 30; i++) {
    const x = i * 63,
      y = i * 29
    const box = [x, y, x + 1053, y + 792]
    const direct = features.filter((p) => p.x >= x && p.y >= y && p.x <= x + 1053 && p.y <= y + 792)
    assert.deepEqual(new Set(query(...box)), new Set(direct))
  }
})
test('deterministic terrain has diverse biomes and no water under city lots', () => {
  const types = new Set()
  for (let i = -radius; i < radius; i += 2)
    for (let j = -radius; j < radius; j += 2) {
      const { x, y } = project({ x: i, y: j })
      types.add(terrain(x, y))
      if (Math.max(Math.abs(i), Math.abs(j)) <= 8) assert.equal(terrain(x, y), 'plain')
      assert.ok(hash(i, j) >= 0 && hash(i, j) < 1)
    }
  for (const name of ['plain', 'forest', 'snow', 'desert', 'mountain', 'water']) assert.ok(types.has(name))
})

test('pinch neither taps nor drags the point below its midpoint; later taps work', async () => {
  const { gestures } = await import('../src/engine/input.ts')
  const el = { style: {}, setPointerCapture() {}, addEventListener() {} }
  const camera = new Camera()
  camera.resize(844, 390)
  const z = camera.z
  const taps = []
  gestures(
    el,
    camera,
    (p) => taps.push(p),
    () => {},
    () => {}
  )
  const emit = (type, id, x) => el['onpointer' + type]({ pointerId: id, clientX: x, clientY: 195, button: 0 })
  emit('down', 1, 372)
  emit('down', 2, 472)
  emit('move', 1, 322)
  emit('move', 2, 522)
  emit('up', 2, 522)
  emit('up', 1, 322)
  assert.equal(taps.length, 0)
  assert.ok(Math.abs(camera.z - 2 * z) < 1e-6)
  assert.ok(Math.hypot(camera.center.x, camera.center.y) < 1e-6)
  emit('down', 3, 300)
  emit('up', 3, 300)
  assert.equal(taps.length, 1)
})

test('camera buttons activate once whether the compatibility click arrives or not', async () => {
  const { cameraButtons } = await import('../src/engine/input.ts')
  const listeners = {}
  cameraButtons({ addEventListener: (key, fn) => (listeners[key] = fn) })
  let activations = 0
  const button = {
    click: () => activations++,
    contains: (target) => target === button,
    closest: () => button,
  }
  const touch = { target: button, pointerId: 4, pointerType: 'touch', isPrimary: true, clientX: 12, clientY: 9 }
  function click(detail = 1) {
    let stopped = false
    listeners.click({ target: button, detail, stopPropagation: () => (stopped = true) })
    if (!stopped) activations++
  }
  listeners.pointerdown(touch)
  listeners.pointerup(touch)
  assert.equal(activations, 1)
  click()
  assert.equal(activations, 1)
  listeners.pointerdown(touch)
  listeners.pointercancel()
  listeners.pointerup(touch)
  assert.equal(activations, 1)
  listeners.pointerdown(touch)
  listeners.pointerup({ ...touch, clientX: 120 })
  assert.equal(activations, 1)
  listeners.pointerdown({ ...touch, pointerType: 'mouse' })
  listeners.pointerup({ ...touch, pointerType: 'mouse' })
  click()
  click(0)
  assert.equal(activations, 3)
})

test('reuse the correct quadrant when zooming past zero while the next high-res tile is pending', async () => {
  const { TerrainCache } = await import('../src/engine/terrain.ts')
  const cache = new TerrainCache()
  const image = {}
  cache.insert('1:-1,-1', image)
  assert.deepEqual(cache.parent(-1, -2, 0), { image, u: 192, v: 0, span: 192 })
  assert.deepEqual(cache.parent(-2, -1, 0), { image, u: 0, v: 192, span: 192 })
  assert.equal(cache.parent(0, 0, 0), undefined)
  cache.insert('2:0,0', image)
  assert.deepEqual(cache.parent(1, 3, 0), { image, u: 96, v: 288, span: 96 })
  assert.equal(cache.parent(0, 0, 2), undefined)
})
