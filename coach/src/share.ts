import type { Session } from './coach'
import { shareFile } from './native'
import { lines } from './shapes'
import { art, base, date, number } from './ui'
import { english, lang, t } from './lang'

const HEAD = '"Alexandria Variable"'
const TEXT = '"IBM Plex Sans Arabic"'

/** Draws the receipt over the coach, in the size of a story. */
async function draw(session: Session, name: (id: string) => string, kg: number, time: number) {
  const load = (src: string) => {
    const image = new Image()
    image.src = src
    return image.decode().then(() => image)
  }
  const [picture, logo] = await Promise.all([load(art('finish')), load(`${base}logo-${lang}.svg`), document.fonts.load(`800 90px ${HEAD}`, 'حيلك'), document.fonts.load(`600 34px ${TEXT}`, 'حيلك'), document.fonts.load(`400 34px ${TEXT}`, 'حيلك')])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const g = canvas.getContext('2d')!
  g.fillStyle = '#ffc933'
  g.fillRect(0, 0, 1080, 1920)
  g.drawImage(picture, 0, 0, 1080, (1080 * picture.naturalHeight) / picture.naturalWidth)
  // The ground goes on in the colour the picture ends with.
  const edge = (1080 * picture.naturalHeight) / picture.naturalWidth
  g.drawImage(picture, 0, picture.naturalHeight - 2, picture.naturalWidth, 1, 0, edge - 2, 1080, 1922 - edge)
  g.direction = english ? 'ltr' : 'rtl'
  const text = (words: string, x: number, y: number, font: string, align: CanvasTextAlign = 'right', wide?: number) => {
    // In English the receipt reads the other way round.
    g.font = font
    g.textAlign = english && align !== 'center' ? (align === 'right' ? 'left' : 'right') : align
    g.fillText(words, english ? 1080 - x : x, y, wide)
  }
  const all = lines(session, name)
  const shown = all.slice(0, 7)
  const height = 470 + shown.length * 66
  const top = 1920 - height - 90
  g.save()
  g.translate(540, top + height / 2)
  g.rotate(-0.025)
  g.translate(-540, -height / 2)
  g.shadowColor = '#07242555'
  g.shadowBlur = 50
  g.shadowOffsetY = 20
  g.fillStyle = '#fffdf8'
  g.beginPath()
  g.moveTo(110, 0)
  // The torn edges of the paper.
  for (let x = 110; x < 970; x += 43) {
    g.lineTo(x + 21.5, -16)
    g.lineTo(x + 43, 0)
  }
  g.lineTo(970, height)
  for (let x = 970; x > 110; x -= 43) {
    g.lineTo(x - 21.5, height + 16)
    g.lineTo(x - 43, height)
  }
  g.closePath()
  g.fill()
  g.shadowColor = 'transparent'
  g.fillStyle = '#072425'
  text(t('فاتورة تمرينة'), 920, 90, `850 60px ${HEAD}`)
  text(t`${t(session.name)}، ${date(session.start)}`, 920, 142, `400 32px ${TEXT}`)
  const rule = (y: number) => {
    g.strokeStyle = '#072425'
    g.lineWidth = 3
    g.setLineDash([10, 10])
    g.beginPath()
    g.moveTo(160, y)
    g.lineTo(920, y)
    g.stroke()
  }
  rule(180)
  shown.forEach((l, i) => {
    const y = 236 + i * 66
    text(l.name, 920, y, `600 34px ${TEXT}`, 'right', 420)
    text(`\u2066${l.what}\u2069`, 440, y, `400 34px ${TEXT}`, 'center')
    text(l.kg, 160, y, `600 34px ${TEXT}`, 'left')
  })
  const end = 210 + shown.length * 66
  rule(end)
  text(t`${time} دقيقة`, 920, end + 66, `600 36px ${TEXT}`)
  text(kg ? t`${number(kg)} كجم` : t(session.name), 160, end + 86, `850 76px ${HEAD}`, 'left', 520)
  text(t('خالص بالعرق'), 920, end + 120, `400 32px ${TEXT}`)
  // The light logo needs the dark ground.
  g.fillStyle = '#0c3a3b'
  g.beginPath()
  g.roundRect(415, end + 146, 250, 100, 28)
  g.fill()
  g.drawImage(logo, 440, end + 164, 200, english ? 54 : 64)
  g.restore()
  return new Promise<Blob>((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/jpeg', 0.92))
}

export async function shareCard(...card: Parameters<typeof draw>) {
  await shareFile(new File([await draw(...card)], 'heelak.jpg', { type: 'image/jpeg' }))
}
