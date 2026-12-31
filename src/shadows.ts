import * as T from 'three'
import { type V } from './space.ts'
import { type Etching } from './ground.ts'

// A small moving orthographic shadow atlas follows the active workshop.
// It is independent of the impossible distances between workshops.
export class Shadows {
  private light = new T.OrthographicCamera(-1, 1, 1, -1, 1, 3000)
  private tile: T.WebGLRenderTarget
  private shader = new T.MeshDepthMaterial({ side: T.DoubleSide })
  private state
  constructor(ink: Etching, res = 1536) {
    this.tile = new T.WebGLRenderTarget(res, res, {
      depthTexture: new T.DepthTexture(res, res),
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
    this.state = ink.uniforms
  }
  expose(renderer: T.WebGLRenderer, scene: T.Scene, actor: T.Group, center: V, radius: number, source: V) {
    const light = this.light
    light.position.copy(center).addScaledVector(source.clone().normalize(), radius * 2)
    light.lookAt(center)
    light.left = light.bottom = -radius
    light.right = light.top = radius
    light.near = radius * 0.15
    light.far = 4 * radius
    light.updateMatrixWorld(true)
    light.updateProjectionMatrix()
    this.state.lightSpace.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    const visible = scene.children.filter((el) => el !== actor && el.visible)
    for (const el of visible) el.visible = false
    scene.overrideMaterial = this.shader
    renderer.setRenderTarget(this.tile)
    renderer.render(scene, light)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
    for (const el of visible) el.visible = true
    this.state.shadowAtlas.value = this.tile.depthTexture
    this.state.shadowed.value = 1
  }
  clear() {
    this.state.shadowed.value = 0
  }
}
