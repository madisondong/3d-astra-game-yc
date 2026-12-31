import * as T from 'three'
import { type Engine } from './engine.ts'
import { type Stroke } from './mark.ts'
import { sheetGeometry } from './paper.ts'
import { v } from './space.ts'

export async function edition(engine: Engine, points: Stroke) {
  const { renderer, print } = engine
  if (engine.mark.points !== points) engine.mark.set(points)
  engine.develop()
  const w = Math.min(2400, renderer.capabilities.maxTextureSize)
  const h = Math.round(w * 0.906)
  const scene = new T.Scene()
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const context = canvas.getContext('2d')!
  const camera = new T.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.01, 10)
  camera.position.z = 1.5
  const f = print.page.mesh.material
  const geometry = sheetGeometry(1, 1, (x, y) => v(x - 0.5, 0.5 - y))
  const paper = new T.Mesh(geometry, f)
  paper.scale.setScalar(0.966)
  const target = new T.WebGLRenderTarget(w, h, { depthBuffer: false })
  const last = renderer.getRenderTarget()
  const options: Record<string, number> = { align: 0, immerse: 0, raw: 0, inked: 1, thin: 0, tick: 65 }
  const saved = new Map<string, number>()
  for (const [key, value] of Object.entries(options)) {
    saved.set(key, f.uniforms[key].value)
    f.uniforms[key].value = value
  }
  scene.add(paper)
  scene.background = new T.Color().setRGB(0.052, 0.07, 0.098)
  const data = context.createImageData(w, h)
  const row = new Uint8Array(w * 4)
  const bytes = new Uint8Array(data.data.buffer)
  try {
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, w, h, bytes)
    for (let i = 0; i < Math.floor(h / 2); i++) {
      const a = i * w * 4,
        b = (h - i - 1) * w * 4
      row.set(bytes.subarray(a, a + w * 4))
      bytes.copyWithin(a, b, b + w * 4)
      bytes.set(row, b)
    }
    context.putImageData(data, 0, 0)
  } finally {
    renderer.setRenderTarget(last)
    geometry.dispose()
    target.dispose()
    for (const [key, value] of saved) f.uniforms[key].value = value
  }
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('PNG export failed'))), 'image/png'),
  )
}
