// Screen-printed imperfections. Tiling a small alpha mask avoids filtering
// large headings every frame as the camera moves.
export function makeInk() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 740
  const ctx = canvas.getContext('2d')
  ctx.fillRect(0, 0, 740, 740)
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 34000; i++) {
    const x = Math.random() * 740
    const y = Math.random() * 740
    const strength = Math.random() ** 6
    ctx.globalAlpha = .08 + .61 * strength
    ctx.fillRect(x, y, 1 + strength, 1 + strength)
    if (strength > .97) {
      ctx.globalAlpha = .36
      ctx.fillRect(x + 2, y - 1, Math.random() * 4, Math.random() * 3)
    }
  }
  document.documentElement.style.setProperty('--ink', 'url(' + canvas.toDataURL() + ')')
}

// A tipped longitude grid based on the motif on the jacket backs.
export function drawGlobe(ctx, angle = 0, ink = '#faf8f3') {
  ctx.save()
  ctx.translate(145, 100)
  ctx.strokeStyle = ctx.fillStyle = ink
  ctx.lineWidth = 3.1
  ctx.rotate(-.34)
  const ellipse = (x, y, rx, ry) => {
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
  ellipse(0, 0, 84, 84)
  ctx.save()
  ctx.clip()
  for (let i = 0; i < 10; i++) {
    const t = i * Math.PI / 10 + angle
    ctx.beginPath()
    for (let j = 0; j <= 48; j++) {
      const a = j * Math.PI / 24
      const x = Math.cos(t) * Math.cos(a)
      const z = Math.sin(t) * Math.cos(a)
      const y = Math.sin(a) * .972 - z * .235
      if (Math.sin(a) * .235 + z * .972 < 0) ctx.moveTo(x * 84, y * 84)
      else ctx.lineTo(x * 84, y * 84)
    }
    ctx.stroke()
  }
  for (let j = -3; j <= 3; j++) {
    const a = j * Math.PI / 8
    const r = Math.cos(a) * 84
    ctx.beginPath()
    ctx.ellipse(0, Math.sin(a) * 81.65, r, r * .235, 0, Math.PI, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  ctx.rotate(-.11)
  ctx.lineWidth = 4
  ellipse(0, 0, 138, 24)
  ctx.restore()
  for (const [x,y,size] of [[44,60,23],[238,139,18]]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.fillStyle = ink
    ctx.beginPath()
    ctx.moveTo(size * .77, 0)
    for (let i = 0; i < 4; i++) {
      ctx.quadraticCurveTo(0, 0, 0, size)
      ctx.rotate(Math.PI / 2)
    }
    ctx.fill()
    ctx.restore()
  }
}

// Draw a single reusable grain tile instead of reading and modifying every
// pixel of the large pass on the phone's main thread.
function paperGrain(ctx, width, height) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 160
  const ink = tile.getContext('2d')
  const dots = ink.createImageData(160,160)
  for (let n = 0; n < dots.data.length; n += 4) {
    const value = 255 * Math.random()
    dots.data[n] = dots.data[n+1] = dots.data[n+2] = value
    dots.data[n+3] = 24
  }
  ink.putImageData(dots,0,0)
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')
  ctx.fillRect(0,0,width,height)
}

export async function printInvite(canvas, logo, serial, portrait) {
  await Promise.all([
    document.fonts.load('400 200px Anton'),
    document.fonts.load('770 48px "Inter Tight"'),
    document.fonts.load('500 40px "Plex Mono"'),
    logo.decode()
  ])
  canvas.width = portrait ? 1080 : 1680
  canvas.height = portrait ? 1344 : 760
  const ctx = canvas.getContext('2d')
  const {width, height} = canvas
  const ink = '#080707'
  const red = '#f32217'
  const split = portrait ? 1032 : 1320

  // Position type by the actual bounds of the ink, including the ampersand.
  function type(label, font, x, y, w, h, color = ink) {
    ctx.save()
    ctx.font = font
    ctx.fillStyle = color
    const box = ctx.measureText(label)
    ctx.translate(x,y)
    ctx.scale(w / (box.actualBoundingBoxLeft + box.actualBoundingBoxRight),
      h / (box.actualBoundingBoxAscent + box.actualBoundingBoxDescent))
    ctx.fillText(label, box.actualBoundingBoxLeft, box.actualBoundingBoxAscent)
    ctx.restore()
  }
  function disc(x, y, radius, fill) {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI*2)
    ctx.fill()
  }

  ctx.beginPath()
  ctx.roundRect(0,0,width,height,32)
  ctx.clip()
  const paper = ctx.createLinearGradient(0,0,width,height*.38)
  const metal = ['#a9a8a7','#f8f7f3','#b9babc','#e4e4e1','#f8f7f4','#b2b1b0','#ececea']
  metal.forEach((color, i) => paper.addColorStop(i / (metal.length - 1), color))
  ctx.fillStyle = paper
  ctx.fillRect(0,0,width,height)

  const center = portrait ? 540 : 660
  const headerY = portrait ? 119 : 126
  const mark = portrait ? 134 : 152
  disc(53 + mark/2, headerY, mark/2 + 7, ink)
  ctx.drawImage(logo,53,headerY - mark/2,mark,mark)
  type('AFTER PARTY','770 70px "Inter Tight"',center-236,headerY-28,472,56)
  ctx.save()
  ctx.translate(center*2-266,headerY-79)
  ctx.scale(.79,.79)
  drawGlobe(ctx,.06,ink)
  ctx.restore()

  const bold = '400 300px Anton'
  if (portrait) {
    type('KENISH',bold,56,235,968,286)
    type('PALAK',bold,56,568,968,286)
    ctx.save()
    ctx.translate(540,544)
    ctx.rotate(-.16)
    disc(0,0,87,red)
    type('&','850 120px "Inter Tight"',-49,-50,98,100,'#fffaf1')
    ctx.restore()
  } else {
    type('KENISH',bold,54,246,568,307)
    type('&',bold,649,351,110,148,red)
    type('PALAK',bold,788,246,478,307)
  }
  const base = portrait ? split : height
  ctx.fillStyle = ink
  ctx.fillRect(54,base-133,center*2-108,3)
  const body = '770 60px "Inter Tight"'
  type('25TH FEBRUARY 2027',body,54,base-92,center*.88,43)
  type('//',body,center+23,base-96,42,51,red)
  type('10 PM ONWARDS',body,center+100,base-92,center-154,43)

  // The tear-off strip runs across the bottom on phones and down the side
  // on larger screens. Its digits match the opening barcode.
  ctx.save()
  if (portrait) ctx.translate(0,split)
  else {
    ctx.translate(split,height)
    ctx.rotate(-Math.PI/2)
  }
  const length = portrait ? width : height
  const depth = (portrait ? height : width)-split
  ctx.fillStyle = ink
  ctx.fillRect(0,0,length,depth)
  ctx.fillStyle = red
  ctx.fillRect(0,0,length,9)
  ctx.fillStyle = '#fffdf6'
  const bars = [5,9,3,2,4,8,4,3,11,3,7,2,5,13,3,4]
  for (let x=64,i=0; x<length-64; i++) {
    const bar = bars[i % bars.length]
    ctx.fillRect(x,50,bar,depth-166)
    x += bar + [4,6,2,4,3][i%5]
  }
  const step = (length-128)/serial.length
  for (let i=0; i<serial.length; i++) {
    type(serial[i], '500 54px "Plex Mono"', 64+step*(i+.5)-14, depth-81, 28,42,'#fffcf7')
  }
  ctx.restore()
  paperGrain(ctx,width,height)
  ctx.globalCompositeOperation = 'destination-out'
  for (const edge of [0,1]) {
    disc(portrait ? edge*width : split, portrait ? split : edge*height, 27, ink)
  }
  ctx.globalCompositeOperation = 'source-over'
}
