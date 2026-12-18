import { drawGlobe, makeInk, printInvite } from './print.js'

const beat = 60 / 140
const $ = selector => document.querySelector(selector)
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = n => Math.min(1, Math.max(n, 0))
const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n))

makeInk()

const notice = $('#notice')
let noticeTimer
function inform(message) {
  notice.textContent = message
  notice.classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => notice.classList.remove('show'), 3800)
}

const track = $('#track')
const sound = $('.sound')
sound.onclick = async () => {
  if (!track.paused) return track.pause()
  try {
    await track.play()
  } catch {
    inform('Sound couldn’t start. Tap Sound to try again.')
  }
}
function showAudioState() {
  $('#sound-state').textContent = track.paused ? 'off' : 'on'
  sound.setAttribute('aria-pressed', String(!track.paused))
}
track.addEventListener('play', showAudioState)
track.addEventListener('pause', showAudioState)

const slides = [...document.querySelectorAll('.slide')]
const names = ['Black & silver', 'Her looks', 'His looks', 'Jacket prints']
let active = 0
function step(amount) {
  active = (active + amount + slides.length) % slides.length
  slides.forEach((slide, index) => {
    slide.classList.toggle('active', index === active)
    slide.setAttribute('aria-hidden', String(index !== active))
  })
  $('.counter').textContent = '0' + (active + 1) + ' / 0' + slides.length
  $('.look-name').textContent = names[active]
}
$('.next').onclick = () => step(1)
$('.prev').onclick = () => step(-1)
$('.gallery').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight') step(1)
  if (e.key === 'ArrowLeft') step(-1)
})
const photos = $('.photos')
let startX
photos.onpointerdown = event => {
  startX = event.clientX
  photos.setPointerCapture(event.pointerId)
}
photos.onpointercancel = () => { startX = null }
photos.onpointerup = event => {
  if (startX == null) return
  const delta = startX - event.clientX
  if (Math.abs(delta) > 40) step(Math.sign(delta))
  startX = null
}

const pass = $('#pass')
const portrait = matchMedia('(max-aspect-ratio: 1/1)')
function renderPass() {
  return printInvite(pass, $('.brand img'), $('#serial').textContent, portrait.matches)
}
let passReady = renderPass()
portrait.addEventListener('change', () => { passReady = renderPass() })
$('.save-invite').onclick = async () => {
  await passReady
  pass.toBlob(blob => {
    const file = document.createElement('a')
    file.href = URL.createObjectURL(blob)
    file.download = 'Kenish & Palak — After Party.png'
    file.click()
    setTimeout(() => URL.revokeObjectURL(file.href), 30000)
  })
}
const globe = $('.globe').getContext('2d')
const photo = $('.photograph')
const headline = $('.headline')
const foot = $('.hero-foot')
const wardrobe = $('.wardrobe')
const downCue = $('.next-chapter')
const title = $('#pass-title')
const actions = $('.pass-actions')
const looks = $('.look-layout')
const ticket = $('.ticket')
const finale = $('.finale')
const rig = $('#rig')
const touch = matchMedia('(pointer: coarse)')
const scene = { scroll: 0, time: 0, x: 0, y: 0, pulse: 0 }
let stage
async function loadStage() {
  if (motion.matches || stage) return
  const gl = rig.getContext('webgl2', { antialias: !touch.matches, alpha: true })
  if (!gl) return
  try {
    const { createStage } = await import('./stage.js')
    stage = createStage(rig, gl)
  } catch (error) {
    console.warn('The lighting rig could not load. Using the static background.', error)
  }
}
loadStage()

let firstLength, secondLength, viewport, heroHeight, resizeTimer
let progress = 0
let targetX = 0, targetY = 0
let needsUpdate = true
function measure() {
  viewport = window.innerHeight
  heroHeight = $('.hero').offsetHeight
  firstLength = wardrobe.offsetTop
  secondLength = finale.offsetTop - firstLength
  // A sliding address bar can emit dozens of resize events per gesture.
  // Resize the drawing buffer once the browser chrome has settled.
  clearTimeout(resizeTimer)
  if (!motion.matches && stage) {
    if (touch.matches) resizeTimer = setTimeout(stage.resize, 130)
    else stage.resize()
  }
  needsUpdate = true
}
measure()
new ResizeObserver(measure).observe($('main'))
window.addEventListener('resize', measure)
window.addEventListener('scroll', () => { needsUpdate = true }, { passive: true })
window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' && e.target !== pass) return
  targetX = 2 * e.clientX / window.innerWidth - 1
  targetY = 2 * e.clientY / viewport - 1
})
function centerView() { targetX = targetY = 0 }
document.documentElement.onpointerleave = centerView
pass.addEventListener('pointerup', centerView)
pass.addEventListener('pointercancel', centerView)
motion.addEventListener('change', () => {
  rig.hidden = motion.matches
  if (stage && !motion.matches) stage.resize()
  needsUpdate = true
  loadStage()
})

// Natural scrolling controls camera distance. Keep the type on its own plane
// so the text stays selectable, sharp and keyboard-accessible throughout.
function updatePage() {
  const top = window.scrollY
  const p = clamp(top / firstLength) + clamp((top - firstLength) / secondLength)
  progress = p
  const enter = smooth(p / .68)
  photo.style.opacity = 1 - enter
  if (motion.matches) {
    rig.hidden = true
    photo.style.transform = headline.style.transform = ticket.style.transform = ''
    looks.style.transform = photos.style.transform = ''
    title.style.opacity = actions.style.opacity = downCue.style.opacity = 1
    headline.style.opacity = foot.style.opacity = looks.style.opacity = 1
    return
  }
  rig.hidden = false
  photo.style.transform = 'scale(' + (1 + .82*enter) + ') rotate(' + (-4*enter) + 'deg)'
  headline.style.transform = 'translate3d(0,' + (.4 * p * heroHeight) + 'px,' + (p * 1190) + 'px)'
  headline.style.opacity = 1 - smooth((p-.03)/.31)
  foot.style.opacity = 1 - smooth(p/.18)
  const approach = smooth((firstLength-top) / ((portrait.matches ? .77 : .93) * viewport))
  const exit = smooth((top - firstLength - secondLength + heroHeight) / (.58*heroHeight))
  looks.style.transform = 'translate3d(0,' + (exit-approach)*viewport*.42 + 'px,' +
    (exit*470 - approach*880) + 'px) rotateY(' + (-approach*34 - exit*32) + 'deg)'
  looks.style.opacity = 1 - Math.max(approach, exit)
  downCue.style.opacity = 1 - smooth(exit * 2.8)
  title.style.opacity = actions.style.opacity = smooth((p - 1.65) / .23)
}
let previous = 0, lastGlobe = -1
function frame(now) {
  requestAnimationFrame(frame)
  const elapsed = now - previous
  const moving = Math.abs(progress - scene.scroll) > .0005
  if (!needsUpdate && (motion.matches || (!moving && elapsed < 32))) return
  previous = now
  if (needsUpdate) updatePage()
  needsUpdate = false
  const p = progress
  // Smooth out the camera's path between irregular touch scroll samples.
  // Retain native scroll physics and the exact anchor positions.
  const damping = touch.matches ? 1 - Math.exp(-elapsed / 64) : 1
  scene.scroll += (progress - scene.scroll) * damping
  if (Math.abs(progress - scene.scroll) < .0005) scene.scroll = progress
  const time = motion.matches ? 0 : now * .001
  if (p < .24 && (time-lastGlobe > .05 || motion.matches)) {
    globe.clearRect(0, 0, 290, 200)
    drawGlobe(globe, time * .24)
    lastGlobe = time
  }
  if (motion.matches) return
  const follow = 1 - Math.exp(-.007*elapsed)
  scene.time = time
  scene.x += (targetX - scene.x)*follow
  scene.y += (targetY - scene.y)*follow
  scene.pulse = track.paused ? 0 : Math.exp(-10 * (track.currentTime % beat))
  stage?.render(scene)
  if (p > .25 && p < 1.75) {
    const turn = portrait.matches ? Math.sin(time*.68)*1.35 : -3
    photos.style.transform = 'rotateY(' + (scene.x*5 + turn) + 'deg) rotateX(' + (-scene.y*4) + 'deg)'
  }
  if (p > 1.05) {
    const approach = smooth((2 - p) / .65)
    const x = scene.x + Math.sin(time * .71) * .28
    const y = scene.y + Math.cos(time * .97) * .21
    ticket.style.transform = 'translate3d(0,' + (-approach*viewport*.35) + 'px,' + (-approach*530) +
      'px) rotateY(' + (x*12-approach*81) + 'deg) rotateX(' + (-y*13+approach*23) +
      'deg) rotateZ(' + ((portrait.matches ? -2.7 : -4) + approach * 33) + 'deg)'
    ticket.style.setProperty('--shine', (50 - x*42 + approach*74)+'%')
  }
}
requestAnimationFrame(frame)
