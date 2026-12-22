// The whole backdrop: a sky that follows the chosen time, a tree that follows
// the season, a bench for two, and fireworks wherever the sky is tapped.

const SEASONS = {
  spring: {
    sunset: 19.75,
    ground: '#1f4a40',
    crest: '#4f9068',
    leaves: ['#f7a8c4', '#ffc9da', '#e886ab'],
    drift: ['#ffc9da', '#ffe3ec'],
    sparks: ['#ff8fbb', '#ffd3e2', '#b5f09a']
  },
  summer: {
    sunset: 20.5,
    ground: '#14463f',
    crest: '#3c8a5c',
    leaves: ['#2f7d55', '#479b62', '#22664a'],
    drift: ['#fff2a0'],
    sparks: ['#ffd84f', '#5fe6d2', '#ff8a73']
  },
  fall: {
    sunset: 19,
    ground: '#55272a',
    crest: '#a5563a',
    leaves: ['#e0803c', '#f2a94e', '#c4532f'],
    drift: ['#f2a94e', '#e0803c'],
    sparks: ['#ffa04f', '#ffd36b', '#ff6f5a']
  },
  winter: {
    sunset: 17.5,
    ground: '#262c60',
    crest: '#dde5fa',
    leaves: null,
    drift: ['#ffffff'],
    sparks: ['#ff9db4', '#a9c8ff', '#d79bff']
  }
}

// Sky colours by hours from sunset: [hours, top, middle, horizon].
const SKY = [
  [-4, [36, 104, 172], [82, 150, 206], [181, 217, 236]],
  [-1, [52, 84, 150], [190, 118, 134], [255, 201, 138]],
  [0, [56, 46, 110], [190, 78, 120], [255, 157, 108]],
  [1, [29, 27, 75], [94, 60, 130], [222, 120, 146]],
  [2.5, [11, 13, 46], [32, 33, 88], [82, 72, 142]]
]

const TAU = Math.PI * 2
const clamp = (n, low = 0, high = 1) => Math.min(high, Math.max(low, n))
const mix = (a, b, t) => a + (b - a) * t
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const rgb = (c) => `rgb(${c.map(Math.round).join()})`

function skyAt(hours) {
  let i = 1
  while (i < SKY.length - 1 && hours > SKY[i][0]) i++
  const [from, ...a] = SKY[i - 1]
  const [to, ...b] = SKY[i]
  const t = clamp((hours - from) / (to - from))
  return a.map((color, stop) => color.map((n, k) => mix(n, b[stop][k], t)))
}

// Same seed, same tree, so it does not reshuffle between frames or seasons.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

const TREE = 600

function paintTree(season) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = TREE
  const ctx = canvas.getContext('2d')
  const random = seeded(29)
  const { leaves } = SEASONS[season]
  const tips = []

  const branch = (x, y, angle, length, width, depth) => {
    const endX = x + Math.cos(angle) * length
    const endY = y + Math.sin(angle) * length
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x + Math.cos(angle + 0.25) * length * 0.5,
      y + Math.sin(angle + 0.25) * length * 0.5,
      endX,
      endY
    )
    ctx.stroke()
    if (depth < 4) tips.push([endX, endY])
    if (!depth) return
    const forks = depth > 3 ? 3 : 2
    for (let i = 0; i < forks; i++) {
      const spread = mix(-0.62, 0.62, i / (forks - 1)) + (random() - 0.5) * 0.4
      branch(
        endX,
        endY,
        angle + spread,
        length * mix(0.66, 0.84, random()),
        width * 0.64,
        depth - 1
      )
    }
  }

  ctx.strokeStyle = '#2b1d33'
  ctx.lineCap = 'round'
  branch(TREE / 2, TREE, -Math.PI / 2, 122, 27, 5)

  if (leaves) {
    for (const [layer, color] of [leaves[2], leaves[0], leaves[1]].entries()) {
      ctx.fillStyle = color
      for (const [x, y] of tips) {
        if (random() < layer * 0.3) continue
        ctx.beginPath()
        ctx.arc(
          x + (random() - 0.5) * 44 - layer * 6,
          y + (random() - 0.5) * 44 - layer * 9,
          mix(34, 13, layer / 2) * mix(0.7, 1.2, random()),
          0,
          TAU
        )
        ctx.fill()
      }
    }
  } else {
    // Bare winter branches get fairy lights.
    for (const [i, [x, y]] of tips.entries()) {
      if (i % 2) continue
      const glow = ctx.createRadialGradient(x, y, 0, x, y, 17)
      const color = ['255,194,207', '255,236,196'][(i / 2) % 2]
      glow.addColorStop(0, `rgba(${color},1)`)
      glow.addColorStop(0.24, `rgba(${color},.9)`)
      glow.addColorStop(0.32, `rgba(${color},.35)`)
      glow.addColorStop(1, `rgba(${color},0)`)
      ctx.fillStyle = glow
      ctx.fillRect(x - 17, y - 17, 34, 34)
    }
  }
  return canvas
}

export function createScene(canvas) {
  const ctx = canvas.getContext('2d')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)')
  const trees = {}
  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random() ** 1.4,
    r: mix(0.4, 1.5, Math.random()),
    phase: Math.random() * TAU
  }))
  const drift = Array.from({ length: 38 }, () => ({
    x: Math.random(),
    y: Math.random(),
    size: mix(0.5, 1, Math.random()),
    phase: Math.random() * TAU,
    color: Math.random()
  }))

  let width = 0
  let height = 0
  let target = { season: 'winter', minutes: 1110, together: false }
  let fromSeason = null
  let seasonFade = 1
  let hours = null
  let bounds = { skyTop: 0, ground: 0 }
  let ground = null
  let guest = 0
  let rockets = []
  let sparks = []
  let queue = []
  let bursts = 0
  let clock = 0
  let last = 0
  let frame = 0

  const goalHours = () => target.minutes / 60 - SEASONS[target.season].sunset
  const treeFor = (season) => (trees[season] ??= paintTree(season))
  const crestY = (x) => {
    const offset = (x - width * 0.45) / Math.max(width, 700)
    return ground - 24 + offset * offset * 150
  }

  function spark(x, y, vx, vy, life, color, gravity, drag) {
    sparks.push({ x, y, vx, vy, life, max: life, color, gravity, drag, trail: [] })
  }

  function burst(x, y, heart) {
    const colors = SEASONS[target.season].sparks
    const size = clamp(Math.min(width, 620) / 390, 0.85, 1.4)
    if (heart) {
      const color = pick(colors)
      for (let i = 0; i < 64; i++) {
        const t = (i / 64) * TAU
        const hx = 16 * Math.sin(t) ** 3
        const hy =
          13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
        spark(x, y, hx * 11 * size, -hy * 11 * size, 1.9, color, 14, 2.1)
      }
      return
    }
    for (let i = 0; i < 80; i++) {
      const angle = Math.random() * TAU
      const speed = Math.sqrt(Math.random()) * 210 * size
      spark(
        x,
        y,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed - 30,
        mix(1.5, 2.8, Math.random()),
        i % 4 ? colors[bursts % colors.length] : '#fff6e8',
        62,
        1.6
      )
    }
  }

  function launch(x, y, heart = bursts % 3 === 2) {
    if (still.matches || y > ground || rockets.length > 6) return
    bursts++
    rockets.push({ x, y: ground, startY: ground, goalY: y, t: 0, heart })
  }

  function celebrate() {
    if (still.matches) return
    const band = Math.max(60, ground - bounds.skyTop)
    queue = [0, 0.35, 0.6, 1.1, 1.5, 1.8, 2.4].map((delay, i) => ({
      at: clock + delay,
      x: width * [0.5, 0.2, 0.8, 0.36, 0.68, 0.18, 0.5][i],
      y: bounds.skyTop + band * [0.15, 0.4, 0.3, 0.05, 0.42, 0.1, 0.12][i],
      heart: i === 0 || i === 6
    }))
  }

  function step(dt) {
    clock += dt
    const ease = 1 - Math.exp(-dt * 6)
    hours += (goalHours() - hours) * ease
    ground += (bounds.ground - ground) * ease
    seasonFade = Math.min(1, seasonFade + dt * 1.6)
    guest = target.together ? Math.min(1, guest + dt / 1.7) : 0

    queue = queue.filter((shot) => {
      if (shot.at > clock) return true
      launch(shot.x, shot.y, shot.heart)
      return false
    })

    rockets = rockets.filter((rocket) => {
      rocket.t += dt / 0.55
      rocket.y = mix(rocket.startY, rocket.goalY, 1 - (1 - clamp(rocket.t)) ** 2)
      if (rocket.t < 1) return true
      burst(rocket.x, rocket.goalY, rocket.heart)
      return false
    })

    for (const s of sparks) {
      const slow = Math.exp(-s.drag * dt)
      s.trail.push(s.x, s.y)
      if (s.trail.length > 22) s.trail.splice(0, 2)
      s.vx *= slow
      s.vy = s.vy * slow + s.gravity * dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.life -= dt
    }
    sparks = sparks.filter((s) => s.life > 0)
  }

  function drawSky() {
    const [top, middle, low] = skyAt(hours)
    const sky = ctx.createLinearGradient(0, 0, 0, ground)
    sky.addColorStop(0, rgb(top))
    sky.addColorStop(0.55, rgb(middle))
    sky.addColorStop(1, rgb(low))
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, width, height)

    const night = clamp((hours - 0.3) / 1.5)
    ctx.fillStyle = '#fff'
    for (const star of stars) {
      ctx.globalAlpha = night * (0.55 + 0.4 * Math.sin(clock * 1.4 + star.phase))
      ctx.beginPath()
      ctx.arc(star.x * width, star.y * ground, star.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1

    // The sun and moon stay in the strip between the words and the hill.
    const high = Math.min(bounds.skyTop + 34, ground - 60)
    const day = clamp((hours + 7) / 7.4)
    if (hours < 0.5)
      disc(width * mix(0.55, 0.86, day), mix(high, ground + 26, day ** 2), 22, '255,236,190')
    if (hours > 0.5)
      disc(width * 0.86, mix(ground + 20, high, clamp((hours - 0.5) / 0.9)), 16, '255,246,232')
  }

  function disc(x, y, r, color) {
    const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 4)
    glow.addColorStop(0, `rgba(${color},.45)`)
    glow.addColorStop(1, `rgba(${color},0)`)
    ctx.fillStyle = glow
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8)
    ctx.fillStyle = `rgb(${color})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, TAU)
    ctx.fill()
  }

  function drawHills() {
    const [, middle] = skyAt(hours)
    for (const [i, lift] of [46, 26].entries()) {
      ctx.fillStyle = rgb(middle.map((n) => n * [0.72, 0.52][i]))
      ctx.beginPath()
      ctx.moveTo(0, ground + 60)
      for (let x = 0; x <= width + 12; x += 12)
        ctx.lineTo(
          x,
          ground - lift - Math.sin(x / (120 - i * 34) + i * 2 + 1) * 13 - Math.sin(x / 47 + i) * 4
        )
      ctx.lineTo(width, ground + 60)
      ctx.fill()
    }
  }

  function drawGround() {
    const season = SEASONS[target.season]
    const hill = (offset) => {
      ctx.beginPath()
      ctx.moveTo(0, height)
      for (let x = 0; x <= width + 10; x += 10) ctx.lineTo(x, crestY(x) + offset)
      ctx.lineTo(width, height)
      ctx.fill()
    }
    ctx.fillStyle = season.crest
    hill(0)
    ctx.fillStyle = season.ground
    hill(9)
  }

  function drawTree() {
    const size = clamp((ground - bounds.skyTop) * 1.05, 120, 330)
    const x = width * 0.45 - Math.min(width * 0.23, 150)
    const place = (season, alpha) => {
      ctx.globalAlpha = alpha
      ctx.drawImage(treeFor(season), x - size / 2, crestY(x) - size + 6, size, size)
    }
    if (seasonFade < 1 && fromSeason) place(fromSeason, 1 - seasonFade)
    place(target.season, seasonFade)
    ctx.globalAlpha = 1
    return size
  }

  // Seen from behind, sitting: everything below the bench back is hidden.
  function person(x, y, u, coat, hair, long, lean) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(lean)
    ctx.fillStyle = coat
    ctx.beginPath()
    ctx.roundRect(-u * 0.42, -u * 1.02, u * 0.84, u * 1.1, [u * 0.36, u * 0.36, 0, 0])
    ctx.fill()
    ctx.fillStyle = hair
    ctx.beginPath()
    ctx.arc(0, -u * 1.3, u * 0.3, 0, TAU)
    if (long) ctx.roundRect(-u * 0.3, -u * 1.32, u * 0.6, u * 0.72, [0, 0, u * 0.22, u * 0.22])
    ctx.fill()
    ctx.restore()
  }

  function drawBench(treeSize) {
    const u = clamp(treeSize * 0.12, 17, 34)
    const x = width * 0.45 + Math.min(width * 0.14, 90)
    const y = crestY(x)
    const seat = y - u * 0.75
    const arrived = 1 - (1 - guest) ** 3
    const lean = clamp((guest - 0.85) / 0.15) * 0.09

    person(x - u * 0.62, seat, u, '#4f6fb5', '#1d1626', false, lean)
    if (guest > 0) {
      const hop = Math.abs(Math.sin(guest * Math.PI * 5)) * (1 - guest) * u * 0.6
      person(
        mix(width + u * 2, x + u * 0.4, arrived),
        seat - hop,
        u,
        '#f27a96',
        '#3a2026',
        true,
        -lean
      )
    }
    ctx.fillStyle = '#5b3a3c'
    ctx.fillRect(x - u * 1.55, seat - u * 0.62, u * 3.1, u * 0.24)
    ctx.fillRect(x - u * 1.55, seat - u * 0.26, u * 3.1, u * 0.24)
    ctx.fillStyle = '#2b1d33'
    ctx.fillRect(x - u * 1.7, seat + u * 0.04, u * 3.4, u * 0.17)
    for (const side of [-1.35, 1.2])
      ctx.fillRect(x + u * side, seat - u * 0.66, u * 0.15, u * 1.55)
  }

  function drawDrift() {
    const { season } = target
    const colors = SEASONS[season].drift
    const fireflies = season === 'summer'
    for (const d of drift) {
      const speed = fireflies ? 0 : season === 'winter' ? 26 : 34
      const sway = Math.sin(clock * 0.7 + d.phase) * (fireflies ? 26 : 16)
      const x = d.x * width + sway
      const travel = d.y * ground + clock * speed * d.size
      const y = fireflies
        ? ground - 14 - d.y * 110 + Math.sin(clock + d.phase * 3) * 9
        : (travel % (ground + 20)) - 10
      if (fireflies && hours < -0.5) continue
      ctx.globalAlpha =
        seasonFade * (fireflies ? clamp(Math.sin(clock * 1.6 + d.phase)) : 0.85)
      ctx.fillStyle = colors[Math.floor(d.color * colors.length)]
      ctx.beginPath()
      if (season === 'winter' || fireflies) ctx.arc(x, y, 2.3 * d.size, 0, TAU)
      else ctx.ellipse(x, y, 5 * d.size, 2.6 * d.size, clock * d.size + d.phase, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  function drawFireworks() {
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#ffe9d0'
    ctx.lineWidth = 2
    for (const rocket of rockets) {
      ctx.globalAlpha = 0.8
      ctx.beginPath()
      ctx.moveTo(rocket.x, rocket.y)
      ctx.lineTo(rocket.x, rocket.y + 26 * (1 - rocket.t))
      ctx.stroke()
    }
    for (const s of sparks) {
      const fade = clamp((s.life / s.max) * 1.7)
      ctx.strokeStyle = ctx.fillStyle = s.color
      ctx.globalAlpha = fade * 0.65
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(s.x, s.y)
      for (let i = s.trail.length - 2; i >= 0; i -= 2)
        ctx.lineTo(s.trail[i], s.trail[i + 1])
      ctx.stroke()
      ctx.globalAlpha = fade
      ctx.fillRect(s.x - 1.2, s.y - 1.2, 2.4, 2.4)
    }
    ctx.globalAlpha = 1
  }

  function draw() {
    if (!width || ground === null) return
    drawSky()
    drawHills()
    const treeSize = drawTree()
    drawBench(treeSize)
    drawFireworks()
    drawDrift()
    drawGround()
  }

  // Reduced motion: jump to the finished picture instead of animating to it.
  function settle() {
    hours = goalHours()
    ground = bounds.ground
    seasonFade = 1
    guest = target.together ? 1 : 0
    draw()
  }

  function tick(now) {
    frame = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (still.matches || ground === null) return
    step(dt)
    draw()
  }

  function layout(next) {
    bounds = next
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const box = canvas.getBoundingClientRect()
    // Resizing clears a canvas, so only do it when the size really changed.
    if (box.width !== width || box.height !== height) {
      width = box.width
      height = box.height
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    }
    ground ??= bounds.ground
    hours ??= goalHours()
    if (still.matches) settle()
    else draw()
  }

  function update(next) {
    if (next.season !== target.season) {
      fromSeason = target.season
      seasonFade = 0
    }
    target = next
    if (still.matches) settle()
  }

  frame = requestAnimationFrame(tick)

  return {
    layout,
    update,
    launch,
    celebrate,
    destroy: () => cancelAnimationFrame(frame)
  }
}
