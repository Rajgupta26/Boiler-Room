import {
  WebGLRenderer, Group, Scene, PerspectiveCamera, FogExp2, Color, Vector3, Object3D,
  InstancedMesh, BoxGeometry, PlaneGeometry, Mesh, MeshBasicMaterial, ShaderMaterial,
  DoubleSide, AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial,
} from 'three'

const UP = new Vector3(0, 1, 0)

// Red spill on the uprights and the ends of the suspended light bars.
function luminousStrips() {
  const plane = new PlaneGeometry()
  const halo = new ShaderMaterial({
    blending: AdditiveBlending, side: DoubleSide, depthWrite: false, transparent: true, forceSinglePass: true,
    vertexShader: `
      varying vec2 vUv;
      varying float distanceToEye;
      void main() {
        vec4 view = modelViewMatrix * instanceMatrix * vec4(position,1.);
        distanceToEye = max(-view.z,0.);
        vUv = uv;
        gl_Position = projectionMatrix * view;
        // Cull a whole strip by its center, never individual corners.
        if ((modelViewMatrix * instanceMatrix[3]).z < -30.) gl_Position = vec4(2.,2.,2.,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying float distanceToEye;
      void main() {
        vec2 p = abs(vUv-.5) * 2.;
        float d = length(vec2(p.x,max(0.,p.y-.67)*2.5));
        float fog = (1.-smoothstep(6.,25.,distanceToEye)) * smoothstep(.8,4.,distanceToEye);
        float core = 1.-smoothstep(.008,.022,d);
        float halo = .58 * exp(-5.*d) + .25*exp(-16.*d);
        gl_FragColor = vec4(1.,.04+core*.32,.015+core*.23, (halo+.53*core)*fog);
      }`
  })
  const strips = new InstancedMesh(plane,halo,72)
  const obj = new Object3D()
  let index = 0
  for (let i=0;i<18;i++) {
    const z = 22 - i*4.5
    for (const side of [-1,1]) {
      obj.position.set(6.345*side,.82,z+.07)
      obj.scale.set(4.15,9.12,1)
      obj.rotation.set(0,0,0)
      obj.updateMatrix()
      strips.setMatrixAt(index++,obj.matrix)
      obj.scale.set(3.6,3.6,1)
      obj.position.set(side*3.25,3.13,z-1.19)
      obj.rotation.set(Math.PI/2,0,0)
      obj.updateMatrix()
      strips.setMatrixAt(index++,obj.matrix)
    }
  }
  return strips
}

// Simulate soft reflections on uneven concrete in world space. This also
// keeps the streaks locked to the lights while the camera moves past them.
function dancefloor() {
  const floor = new Mesh(new PlaneGeometry(44, 90), new ShaderMaterial({
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 pos = modelMatrix * vec4(position,1.);
        vWorld = pos.xyz;
        gl_Position = projectionMatrix * viewMatrix * pos;
      }`,
    fragmentShader: `
      varying vec3 vWorld;
      float grain(vec2 p) {
        vec3 v = fract(p.xyx*.1031);
        v += dot(v, v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      void main() {
        vec3 v = vWorld-cameraPosition;
        vec2 p = vWorld.xz;
        float g = grain(floor(p * vec2(76.,190.)));
        float roughness = .13*(g-.5) + .12*(grain(floor(p*vec2(8.,35.)))-.5);
        p += roughness;
        float along = abs(mod(p.y-22.+2.25,4.5)-2.25);
        float pane = abs(p.x);
        float lights = exp(-2.2*abs(pane-6.36)-along*.95);
        float mist = .27*exp(-.85*abs(pane-5.8));
        float t = 2.25/(3.13+4.5+cameraPosition.y);
        vec2 upside = (p-cameraPosition.xz)/t + cameraPosition.xz;
        float barZ = abs(mod(upside.y-20.81+2.25,4.5)-2.25);
        float bar = exp(-1.35*abs(abs(upside.x)-3.25)-1.35*max(0.,barZ-1.22));
        float amount = (mist+lights+.27*bar) * (.53+.47*g);
        vec3 concrete = vec3(.033,.017,.023) + vec3(.85,.085,.06)*amount;
        concrete = mix(concrete,vec3(.145,.009,.01),smoothstep(4.,24.,length(v)));
        gl_FragColor = vec4(concrete,1.);
      }`
  }))
  floor.position.set(0,-2.25,-16)
  floor.rotation.x = -Math.PI/2
  return floor
}
const clamp = n => Math.max(0, Math.min(n, 1))

// Volumetric falloff across a cone of haze, with a brighter LED core.
function beamMaterial() {
  return new ShaderMaterial({
    transparent: true, depthWrite: false, side: DoubleSide, forceSinglePass: true, blending: AdditiveBlending,
    uniforms: { strength: { value: .5 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = vec2(position.x * (0.02 + uv.y), uv.y);
        vec3 pos = position;
        pos.x *= 0.02 + uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      uniform float strength;
      void main() {
        float r = abs(vUv.x) * 2. / (.02 + vUv.y);
        float glow = pow(max(1.-r,0.), 2.) * .42;
        float core = 1.-smoothstep(.01,.24,r);
        float beam = (glow + .24 * core) * pow(1.-vUv.y, 1.52);
        gl_FragColor = vec4(1.,.13,.085,beam * strength);
      }`
  })
}

// Batch the steel beams, diagonal bracing and LED strips into a single draw.
function warehouse() {
  const parts = []
  const pose = new Object3D()
  const bar = (a, b, radius, color) => {
    const start = new Vector3(...a)
    const span = new Vector3(...b).sub(start)
    pose.position.copy(start).addScaledVector(span, .5)
    pose.scale.set(radius, span.length(), radius)
    pose.quaternion.setFromUnitVectors(UP, span.normalize())
    pose.updateMatrix()
    parts.push([pose.matrix.clone(), color])
  }
  for (const side of [-1, 1]) {
    const x = side * 3.25
    for (let k = 0; k < 4; k++) {
      const y = 3.35 + (k % 2) * .44
      const u = x + (k < 2 ? -.22 : .22)
      bar([u,y,24], [u,y,-57], .066, k % 2 ? 0x250504 : 0x75110a)
    }
    for (let i = 0; i < 108; i++) {
      const z = 24 - i * .75
      const a = i % 2 ? 3.35 : 3.79
      const b = i % 2 ? 3.79 : 3.35
      bar([x - side*.22, a, z], [x - side*.22, b, z-.75], .04, 0x6e0e0b)
      bar([x - .22, 3.35, z], [x + .22, 3.35, z-.75], .039, 0x400502)
    }
    for (let i = 0; i < 18; i++) {
      const z = 22 - i * 4.5
      const w = 6.6 * side
      bar([w,-2.25,z], [w,4.7,z], .4, 0x130505)
      bar([w*.965,-2.23,z], [w*.965,3.91,z], .066, 0xfc1006)
      bar([w*.963,-2.26,z], [w*.963,-4.85,z], .08, 0x710200)
      bar([x,3.25,z], [x,3.25,z-2.38], .155, 0x940500)
      bar([x,3.16,z], [x,3.16,z-2.38], .056, 0xff5244)
      bar([w,-2.16,z], [w,-2.16,z-4.48], .04, 0xff2715)
      if (side < 0) {
        bar([w,4.3,z], [-w,4.3,z], .23, 0x270504)
        bar([w,4.15,z], [-w,4.15,z], .026, 0xbe1106)
      }
    }
  }
  const steel = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), parts.length)
  parts.forEach(([matrix, color], index) => {
    steel.setMatrixAt(index, matrix)
    steel.setColorAt(index, new Color(color))
  })
  return steel
}

function makeShaft(geometry, material) {
  const ray = new Mesh(geometry, material)
  ray.frustumCulled = false
  const span = new Vector3()
  ray.aim = (x, y, z, dx, dy, dz, width) => {
    ray.position.set(x,y,z)
    span.set(dx,dy,dz)
    ray.scale.set(width,span.length(),1)
    ray.quaternion.setFromUnitVectors(UP,span.normalize())
  }
  return ray
}

export function createStage(canvas, gl) {
  const renderer = new WebGLRenderer({ canvas, context: gl, alpha: true })
  const scene = new Scene()
  const camera = new PerspectiveCamera(62, 1, .1, 68)
  scene.fog = new FogExp2(0x180101, .082)

  const room = new Group()
  scene.add(room)
  room.add(warehouse(), luminousStrips(), dancefloor())

  const plane = new PlaneGeometry(1,1).translate(0,.5,0)
  const fixture = beamMaterial()
  const spots = Array.from({length: 32}, () => makeShaft(plane, fixture))
  room.add(...spots)

  // Separate foreground lights track the vanishing points in each photo.
  const lasers = beamMaterial()
  const fan = Array.from({length: 8}, () => makeShaft(plane, lasers))
  scene.add(...fan)
  const motes = new BufferGeometry()
  const verts = Array.from({length: 1650}, () => [
    (Math.random() - .5) * 17, (Math.random() - .5) * 9, Math.random() * 72 - 48
  ]).flat()
  motes.setAttribute('position', new Float32BufferAttribute(verts, 3))
  const dust = new Points(motes, new PointsMaterial({
    transparent: true, color: 0xff9073, size: .013, opacity: .31, depthWrite: false,
    blending: AdditiveBlending
  }))
  scene.add(dust)
  const touch = matchMedia('(pointer: coarse)')
  let height, width, originX, originY, lastWidth, lastHeight, narrow
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h || (w === lastWidth && h === lastHeight)) return
    lastWidth = w
    lastHeight = h
    const aspect = w / h
    const portrait = aspect <= 1
    // Reframe both lighting rails in portrait while keeping the vertical
    // vanishing point and the photo's laser origins in the same place.
    narrow = clamp((1.36 - aspect) / .83)
    camera.aspect = Math.max(aspect, 1.36)
    camera.updateProjectionMatrix()
    const photoAspect = portrait ? 941/1672 : 1672/941
    height = 2 * Math.tan(camera.fov * Math.PI / 360) * 8
    width = height * camera.aspect
    originX = width * Math.max(photoAspect/aspect,1) * (portrait ? .188 : .132)
    originY = height * (portrait ? -.185 : -.052)
    // Limit transparent overdraw on high-density phones. Text and the
    // ticket stay at their native resolution on separate layers.
    const ratio = Math.min(window.devicePixelRatio, touch.matches ? 1.125 : 1.65,
      Math.sqrt((touch.matches ? 520000 : 2400000)/(w*h)))
    renderer.setDrawingBufferSize(w, h, ratio)
  }
  resize()
  // Warm up the floor and lights before the first swipe reveals the room.
  renderer.compileAsync(scene, camera)
  return {
    resize,
    render({ scroll, time, x, y, pulse }) {
      const enter = clamp((scroll - .09) / .5)
      canvas.style.opacity = Math.min(1, Math.abs(scroll-.09) / (scroll<.09 ? .09 : .34))
      const travel = Math.sin(scroll * Math.PI)
      const z = 22 - scroll * 20.25
      const sway = Math.sin(scroll * Math.PI * 1.5) * (1.3 - narrow * .75)
      camera.position.set(sway + x * .47, -travel * .57 + y * .22, z)
      camera.rotation.set(.024*y - .1*travel, .076*sway - x*.04, -(.125 - .063*narrow)*travel, 'YXZ')
      room.visible = enter > 0
      // The rig recedes into fog at rest, then lights up as the viewer moves.
      scene.fog.density = .058 + .1*(1-enter) + .02*(1-Math.abs(travel))
      fixture.uniforms.strength.value = .6 + Math.abs(travel)*1.16 + .22*pulse
      if (room.visible) {
        spots.forEach((ray,i) => {
          const side = i%2 ? 1 : -1
          const row = Math.floor(i/2)
          const depth = 20 - row*4.5
          const distance = z - depth
          ray.visible = distance > .2 && distance < 23
          if (!ray.visible) return
          const shift = Math.sin(time*.52 + row*1.7)
          ray.aim(side*3.23, 3.11, depth, -side * (3.7 + shift * 5), -7.3, -1.6, 2.5)
        })
      }
      lasers.uniforms.strength.value = (1-enter) * (.7 + pulse*.16)
      fan.forEach((ray,i) => {
        ray.visible = enter < 1
        const side = i%2 ? 1 : -1
        const wave = Math.sin(time*.37 + i*.12)
        ray.aim(camera.position.x + originX*side, camera.position.y + originY, z-8,
          side*width*.65, (.28 + .087*i + wave*.14)*height, .25, .2)
      })
      dust.position.y = .25 * Math.sin(time * .34)
      dust.position.x = Math.cos(time * .18)
      renderer.render(scene,camera)
    }
  }
}
