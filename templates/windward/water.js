import * as T from './three.module.js';

const level = -1.45;

// Seamless, mip-filtered noise. The shader stretches each band along the current.
function currentMap() {
  const pixels = new Uint8Array(128 * 128 * 4);
  let s = 413;
  for (let i = 0; i < pixels.length; ++i) {
    s = Math.imul(1664525, s) + 1013904223;
    pixels[i] = s >>> 24;
  }
  const tex = new T.DataTexture(pixels, 128, 128);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

export function water() {
  const mirror = new T.PerspectiveCamera();
  const target = new T.WebGLRenderTarget(8, 8);
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.fog),
    clock: { value: 0 },
    stage: { value: 0 },
    waves: { value: currentMap() },
    reflected: { value: target.texture },
    enabled: { value: 0 },
    mirrorVP: { value: new T.Matrix4() },
    sun: { value: new T.Vector3(-.179, .231, -1).normalize() },
  };
  const material = new T.ShaderMaterial({
    uniforms, fog: true,
    vertexShader: `
      #include <common>
      #include <fog_pars_vertex>
      #include <logdepthbuf_pars_vertex>
      uniform mat4 mirrorVP;
      varying vec3 place;
      varying vec4 projected;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        place = world.xyz;
        projected = mirrorVP * world;
        vec4 mvPosition = viewMatrix * world;
        gl_Position = projectionMatrix * mvPosition;
        #include <logdepthbuf_vertex>
        #include <fog_vertex>
      }`,
    fragmentShader: `
      #include <common>
      #include <fog_pars_fragment>
      #include <logdepthbuf_pars_fragment>
      uniform sampler2D waves, reflected;
      uniform float clock, stage, enabled;
      uniform vec3 sun;
      varying vec3 place;
      varying vec4 projected;
      void main() {
        #include <logdepthbuf_fragment>
        vec3 view = normalize(place - cameraPosition);
        float grazing = 1. - clamp(-view.y, 0., 1.);
        vec2 uv = place.xz;
        if (stage < 1.5) {
          float cells = stage < .5 ? 14. : 4.;
          uv = floor(uv * cells) / cells;
        }
        vec2 deep = texture2D(waves, (uv * vec2(.33, 1.3) + vec2(.35, -.46)*clock)/128.).rg - .5;
        vec2 wave = texture2D(waves, (uv * vec2(1.07, 6.7) + vec2(.43, 1.2)*clock + deep*.65)/128.).gb - .5;
        vec2 fine = texture2D(waves, (uv * vec2(2.3, 13.6) + vec2(-.69, -1.6)*clock)/128.).ba - .5;
        float ridge = wave.x + deep.x*.44 + fine.y*.43;
        if (stage < 2.5) ridge = floor(ridge*9.) / 9.;
        float fresnel = grazing*grazing;
        vec3 tint = mix(vec3(.013,.082,.097), vec3(.091,.395,.384), grazing);
        vec3 water = tint * (1. + ridge*.4 + wave.y*.17 + deep.y*.29);
        if (enabled > .5 && projected.w > 0.) {
          vec2 duv = (wave + .7*deep + .28*fine) * vec2(.014, .041);
          vec2 st = .5 + .5*projected.xy/projected.w + duv;
          vec3 reflectedLight = texture2D(reflected, clamp(st, .003, .997)).rgb;
          float opacity = min(.87, .24 + .54*fresnel + step(4.,stage)*.09);
          water = mix(water, reflectedLight * vec3(.85,.94,.95), opacity);
        } else {
          water = mix(water, vec3(1.,.72,.41), .62*fresnel*fresnel);
        }
        // Break the reflection of the sun into painterly glints rather than a line.
        vec2 ray = view.xz / max(.001, length(view.xz));
        float da = length(ray - normalize(sun.xz));
        float track = exp(-32.*da*da) * smoothstep(.05,.71,grazing);
        float gold = 1. - smoothstep(.018, .145, da);
        float gleam = smoothstep(.23, .4, ridge + .14*gold);
        float glint = smoothstep(.33,.46, fine.x + wave.y*.48);
        water = mix(water, vec3(1.,.56,.18), track*(.07+.23*gold));
        water += (glint*.58 + gleam*1.3) * vec3(1.42,1.1,.48) * track;
        water += vec3(.19,.24,.19) * smoothstep(.37,.48,ridge) * grazing;
        gl_FragColor = vec4(water, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  material.userData.color = '#4b9698';
  const mesh = new T.Mesh(new T.PlaneGeometry(460, 460).rotateX(-Math.PI / 2), material);
  mesh.position.y = level;
  const size = new T.Vector2(), aim = new T.Vector3();
  const plane = new T.Plane(), clip = new T.Vector4(), corner = new T.Vector4();
  const normal = new T.Vector3(0, 1, 0);
  const prev = new T.Vector3(), rot = new T.Quaternion();
  let prevStage = -1, prevTime = -Infinity;
  const api = {mesh, update, reflections: true, sun: uniforms.sun.value, dispose};
  function update(time, camera, stage, renderer, scene) {
    uniforms.clock.value = time;
    uniforms.stage.value = stage;
    mesh.position.set(camera.position.x, level, camera.position.z);
    if (!mesh.visible || !api.reflections || !renderer?.isWebGLRenderer ||
        !scene || (stage > 0 && stage < 4) || camera.position.y <= level) {
      uniforms.enabled.value = 0;
      prevStage = -1;
      return;
    }
    renderer.getDrawingBufferSize(size);
    const scale = stage === 0 ? Math.min(.32, 560 / size.x) : Math.min(.5, 1100 / size.x);
    const w = Math.max(1, Math.round(size.x*scale)), h = Math.max(1, Math.round(size.y*scale));
    const elapsed = time - prevTime;
    // Reuse the previous view projection between captures. The ripples themselves
    // continue moving every frame, even when the camera is stationary.
    const stable = camera.position.distanceToSquared(prev) < .001 && rot.angleTo(camera.quaternion) < .002;
    if (prevStage === stage && w === target.width && h === target.height &&
        elapsed >= 0 && elapsed < (stable ? .19 : stage === 0 ? .079 : .029)) return;
    target.setSize(w, h);
    camera.updateWorldMatrix(true, false);
    mirror.position.setFromMatrixPosition(camera.matrixWorld);
    mirror.position.y = 2*level - mirror.position.y;
    mirror.up.setFromMatrixColumn(camera.matrixWorld, 1).reflect(normal);
    aim.setFromMatrixColumn(camera.matrixWorld, 2).negate().reflect(normal).add(mirror.position);
    mirror.lookAt(aim);
    mirror.near = camera.near;
    mirror.far = camera.far;
    mirror.layers.mask = camera.layers.mask;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.updateMatrixWorld();
    // Oblique near plane prevents submerged terrain occluding the reflected sky.
    plane.set(normal, -level).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    corner.set(Math.sign(clip.x), Math.sign(clip.y), 1, 1).applyMatrix4(camera.projectionMatrixInverse);
    const d = clip.dot(corner);
    if (d < .00001) {
      uniforms.enabled.value = 0;
      prevStage = -1;
      return;
    }
    clip.multiplyScalar(2 / d);
    const m = mirror.projectionMatrix.elements;
    m[2] = clip.x; m[6] = clip.y; m[10] = clip.z + 1; m[14] = clip.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    uniforms.mirrorVP.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const output = renderer.getRenderTarget(), shadow = renderer.shadowMap.autoUpdate;
    try {
      mesh.visible = false;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      if (!renderer.autoClear) renderer.clear();
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(output);
      renderer.shadowMap.autoUpdate = shadow;
      mesh.visible = true;
    }
    prevTime = time;
    prevStage = stage;
    prev.copy(camera.position);
    rot.copy(camera.quaternion);
    uniforms.enabled.value = 1;
  }
  function dispose() {
    target.dispose();
    uniforms.waves.value.dispose();
    mesh.geometry.dispose();
    material.dispose();
  }
  return api;
}
