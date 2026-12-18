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
const hero = $('.hero')
const headline = $('.headline')
const foot = $('.hero-foot')
const wardrobe = $('.wardrobe')
const downCue = $('.next-chapter')
const title = $('#pass-title')
const actions = $('.pass-actions')
const looks = $('.look-layout')
const ticket = $('.ticket')
const glint = $('.glint')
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

let firstLength, secondLength, heroHeight
let targetX = 0, targetY = 0
let needsUpdate = true
function measure() {
  heroHeight = hero.offsetHeight
  firstLength = wardrobe.offsetTop
  secondLength = finale.offsetTop - firstLength
  if (!motion.matches) stage?.resize()
  needsUpdate = true
}
measure()
// These sections use the stable small viewport height. A toolbar sliding
// in or out shouldn't remeasure the route or reallocate the WebGL buffer.
const sections = new ResizeObserver(measure)
sections.observe(hero)
sections.observe(wardrobe)
window.addEventListener('scroll', () => { needsUpdate = true }, { passive: true })
window.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' && e.target !== pass) return
  targetX = 2 * e.clientX / window.innerWidth - 1
  targetY = 2 * e.clientY / heroHeight - 1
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
  // The browser already animates touch momentum and snapping. Sample once
  // for both layers so the rig can't trail the text on a direction change.
  scene.scroll = p
  const enter = smooth(p / .68)
  photo.style.opacity = 1 - enter
  if (motion.matches) {
    rig.hidden = true
    photo.style.transform = headline.style.transform = ticket.style.transform = ''
    looks.style.transform = photos.style.transform = glint.style.transform = ''
    title.style.opacity = actions.style.opacity = downCue.style.opacity = 1
    headline.style.opacity = foot.style.opacity = looks.style.opacity = 1
    return
  }
  photo.style.transform = 'scale(' + (1 + .82*enter) + ') rotate(' + (-4*enter) + 'deg)'
  // Stop before the invisible headline reaches the perspective plane.
  const intro = Math.min(p, .34)
  headline.style.transform = 'translate3d(0,' + (.4 * intro * heroHeight) + 'px,' + (intro * 1190) + 'px)'
  headline.style.opacity = 1 - smooth((p-.03)/.31)
  foot.style.opacity = 1 - smooth(p/.18)
  const approach = smooth((firstLength-top) / ((portrait.matches ? .77 : .93) * heroHeight))
  const exit = smooth((top - firstLength - secondLength + heroHeight) / (.58*heroHeight))
  looks.style.transform = 'translate3d(0,' + (exit-approach)*heroHeight*.42 + 'px,' +
    (exit*470 - approach*880) + 'px) rotateY(' + (-approach*34 - exit*32) + 'deg)'
  looks.style.opacity = 1 - Math.max(approach, exit)
  downCue.style.opacity = 1 - smooth(exit * 2.8)
  title.style.opacity = actions.style.opacity = smooth((p - 1.65) / .23)
}
let previous = 0, lastGlobe = -1
function frame(now) {
  requestAnimationFrame(frame)
  const elapsed = now - previous
  if (!needsUpdate && (motion.matches || elapsed < 32)) return
  previous = now
  if (needsUpdate) updatePage()
  needsUpdate = false
  const p = scene.scroll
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
  if (p > .25 && p < 1.55) {
    const turn = portrait.matches ? Math.sin(time*.68)*1.35 : -3
    photos.style.transform = 'rotateY(' + (scene.x*5 + turn) + 'deg) rotateX(' + (-scene.y*4) + 'deg)'
  }
  if (p > 1.05) {
    const approach = smooth((2 - p) / .65)
    const x = scene.x + Math.sin(time * .71) * .28
    const y = scene.y + Math.cos(time * .97) * .21
    ticket.style.transform = 'translate3d(0,' + (-approach*heroHeight*.35) + 'px,' + (-approach*530) +
      'px) rotateY(' + (x*12-approach*81) + 'deg) rotateX(' + (-y*13+approach*23) +
      'deg) rotateZ(' + ((portrait.matches ? -2.7 : -4) + approach * 33) + 'deg)'
    glint.style.transform = 'translate3d(' + (-25 + x*21 - approach*37) + '%,0,0)'
  }
}
requestAnimationFrame(frame)
