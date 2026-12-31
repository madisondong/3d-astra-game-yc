import { TAU } from './space.ts'

export function brassDial(canvas: HTMLCanvasElement) {
  const width = 510,
    r = width / 2
  canvas.width = canvas.height = width
  const face = document.createElement('canvas')
  face.width = face.height = width
  const ctx = face.getContext('2d')!,
    visible = canvas.getContext('2d')!
  ctx.translate(r, r)
  visible.translate(r, r)
  const gold = ctx.createLinearGradient(-132, -236, 130, 240)
  const rings = ['#b9915d', '#f9dca2', '#bd8a4b', '#8e622f', '#efc581', '#ba894e', '#6a4e31']
  rings.forEach((c, i) => gold.addColorStop(i / (rings.length - 1), c))
  function arc(rad: number, w: number, color: CanvasGradient | string, fill = false) {
    ctx.beginPath()
    ctx.arc(0, 0, rad, 0, TAU)
    if (fill) {
      ctx.fillStyle = color
      ctx.fill()
    } else {
      ctx.lineWidth = w
      ctx.strokeStyle = color
      ctx.stroke()
    }
  }
  arc(252, 1.5, '#866f51')
  for (let i = 0; i < 100; i++) {
    ctx.rotate(TAU / 100)
    ctx.strokeStyle = i % 5 ? '#786245' : '#f2c387'
    ctx.lineWidth = i % 5 ? 1 : 2.8
    ctx.beginPath()
    ctx.moveTo(0, 246)
    ctx.lineTo(0, i % 5 ? 238 : 233)
    ctx.stroke()
  }
  arc(219, 25, gold)
  arc(224, 2, '#725638')
  arc(212, 3, '#9a7346')
  for (let i = 0; i < 13; i++) {
    ctx.rotate(TAU / 13)
    ctx.fillStyle = gold
    ctx.beginPath()
    ctx.moveTo(-18, 34)
    ctx.bezierCurveTo(-5, 55, -3, 185, -16, 208)
    ctx.lineTo(16, 208)
    ctx.bezierCurveTo(3, 185, 5, 55, 18, 34)
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(0, 43)
    ctx.lineTo(0, 205)
    ctx.strokeStyle = '#72502d'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 218, 4.5, 0, TAU)
    ctx.fillStyle = '#4f3927'
    ctx.fill()
  }
  arc(43, 1, gold, true)
  arc(39, 3, '#342e25')
  arc(30, 1, '#21232a', true)
  arc(26, 3, gold)
  arc(16, 1, gold, true)
  return (time: number) => {
    if (canvas.offsetWidth <= 0) return
    visible.clearRect(-r, -r, width, width)
    visible.save()
    visible.rotate((time * TAU) / 20)
    visible.drawImage(face, -r, -r)
    visible.restore()
  }
}
