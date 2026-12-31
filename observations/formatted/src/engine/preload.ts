import { generate } from './terrain.ts'

// One transferable image per request. The main thread decides what is still useful.
self.onmessage = ({ data: [i, j, lod] }: MessageEvent<number[]>) => {
  const canvas = generate(i, j, lod)
  if (canvas instanceof OffscreenCanvas) {
    const bitmap = canvas.transferToImageBitmap()
    self.postMessage(bitmap, { transfer: [bitmap] })
  }
}
