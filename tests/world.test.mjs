import test from 'node:test'
import assert from 'node:assert/strict'
import { project, unproject, Camera, radius } from '../src/engine/camera.ts'
import { features, terrain, query, hash } from '../src/world.ts'

test('isometric axes round-trip in all quadrants',()=>{
  for(let i=-100;i<=100;i+=5) for(let j=-100;j<=100;j+=5)
    assert.deepEqual(unproject(project({x:i,y:j})),{x:i,y:j})
})
test('mouse zoom preserves the exact land under the pointer, pan is bounded',()=>{
  const cam=new Camera()
  cam.resize(1340,820)
  const p={x:384,y:273}
  const land=cam.world(p)
  cam.zoomAt(p,cam.z*1.72)
  const again=cam.screen(land)
  assert.ok(Math.hypot(p.x-again.x,p.y-again.y)<1e-6)
  cam.pan(1e6,-1e6)
  const {x,y}=unproject(cam.center)
  assert.ok(Math.abs(x)<=radius&&Math.abs(y)<=radius)
})
test('indexed map queries agree with a linear scan',()=>{
  assert.ok(features.length>200)
  for(let i=-30;i<30;i++) {
    const x=i*63, y=i*29
    const box=[x,y,x+1053,y+792]
    const direct=features.filter(p=>p.x>=x&&p.y>=y&&p.x<=x+1053&&p.y<=y+792)
    assert.deepEqual(new Set(query(...box)),new Set(direct))
  }
})
test('deterministic terrain has diverse biomes and no water under city lots',()=>{
  const types=new Set()
  for(let i=-radius;i<radius;i+=2) for(let j=-radius;j<radius;j+=2) {
    const {x,y}=project({x:i,y:j})
    types.add(terrain(x,y))
    if(Math.max(Math.abs(i),Math.abs(j))<=8) assert.equal(terrain(x,y),'plain')
    assert.ok(hash(i,j)>=0&&hash(i,j)<1)
  }
  for(const name of ['plain','forest','snow','desert','mountain','water']) assert.ok(types.has(name))
})
