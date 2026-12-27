import * as T from "three";
import type { GooseAnimationKey } from "./types";

// Cross sections run from belly to crown. Each ring specifies height,
// fore/aft center, fore/aft radius and half-width in model space.
const profile = [
  [0.39, -0.08, 0.01, 0.01],
  [0.42, -0.09, 0.32, 0.27],
  [0.5, -0.11, 0.54, 0.41],
  [0.66, -0.11, 0.72, 0.52],
  [0.85, -0.1, 0.82, 0.56],
  [1.05, -0.09, 0.86, 0.54],
  [1.2, -0.04, 0.82, 0.47],
  [1.29, 0.04, 0.71, 0.4],
  [1.34, 0.15, 0.59, 0.35],
  [1.39, 0.32, 0.4, 0.29],
  [1.46, 0.45, 0.245, 0.24],
  [1.61, 0.46, 0.21, 0.21],
  [1.91, 0.44, 0.19, 0.19],
  [2.15, 0.433, 0.19, 0.19],
  [2.29, 0.437, 0.215, 0.21],
  [2.36, 0.46, 0.268, 0.246],
  [2.47, 0.48, 0.326, 0.288],
  [2.6, 0.477, 0.335, 0.298],
  [2.72, 0.461, 0.292, 0.263],
  [2.81, 0.454, 0.2, 0.195],
  [2.856, 0.458, 0.095, 0.09],
  [2.866, 0.46, 0.001, 0.001],
];

function plumage() {
  const count = 48;
  const geometry = new T.BufferGeometry();
  const points = new T.BufferAttribute(
    new Float32Array(profile.length * count * 3),
    3,
  );
  geometry.setAttribute("position", points);
  const triangles: number[] = [];
  profile.forEach((_, j) => {
    if (!j) return;
    for (let k = 0; k < count; k++) {
      const a = (j - 1) * count + k,
        b = (j - 1) * count + ((k + 1) % count);
      triangles.push(a, a + count, b, b, a + count, b + count);
    }
  });
  geometry.setIndex(triangles);
  function bend(lean: number, nod: number, stretch: number) {
    profile.forEach(([y, x, r, w], j) => {
      const t = T.MathUtils.smoothstep(y, 1.32, 2.32);
      const pitch = nod * T.MathUtils.smoothstep(y, 1.9, 2.42);
      // Pivot the skull around the jaw as a unit. Rotating each ring
      // in place would flatten the crown when the goose looks down.
      const cy = y - 2.53;
      const height = y + t * stretch + cy * (Math.cos(pitch) - 1);
      const center = x + t * lean - cy * Math.sin(pitch);
      for (let k = 0; k < count; k++) {
        const theta = (k / count) * Math.PI * 2;
        const dx = r * Math.cos(theta);
        points.setXYZ(
          j * count + k,
          center + dx * Math.cos(pitch),
          height + dx * Math.sin(pitch),
          w * Math.sin(theta),
        );
      }
    });
    points.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }
  return { geometry, bend };
}

export function createModel(canvas: HTMLCanvasElement, size = 512) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(size, size, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.74, 1.74, 1.74, -1.74, 0.1, 30);
  camera.position.set(0, 2.42, 9);
  camera.lookAt(0, 1.47, 0);
  const key = new T.DirectionalLight(0xfff3df, 1.88);
  key.position.set(3, 6, 4);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -2,
    right: 2,
    top: 3,
    bottom: -2,
    near: 0.1,
    far: 16,
  });
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.00035;
  const rim = new T.DirectionalLight(0xe0f4ff, 1.86);
  rim.position.set(-3, 4, -4);
  scene.add(key, rim, new T.HemisphereLight(0xfffafa, 0xb9c8e4, 1.6));
  const root = new T.Group(),
    body = new T.Group(),
    face = new T.Group();
  scene.add(root);
  root.add(body);
  body.add(face);
  const material = (color: number, roughness = 0.78) =>
    new T.MeshStandardMaterial({ color, roughness });
  const snow = material(0xfffcf2),
    wing = material(0xf3f3ed),
    feather = material(0xe2e6e9),
    feet = material(0xff7418),
    bill = material(0xff941f, 0.44),
    dark = material(0x271e21, 0.18),
    lip = material(0x6a2819),
    glint = new T.MeshBasicMaterial({ color: 0xffffff });
  const sphere = new T.SphereGeometry(1, 36, 24);
  function part(
    parent: T.Object3D,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    geometry: T.BufferGeometry = sphere,
  ) {
    const object = new T.Mesh(geometry, mat);
    object.position.set(x, y, z);
    object.scale.set(a, b, c);
    object.receiveShadow = object.castShadow = true;
    parent.add(object);
    return object;
  }
  const skin = plumage();
  part(body, snow, 0, 0, 0, 1, 1, 1, skin.geometry);
  for (const k of [-1, 0, 1]) {
    const tail = part(body, wing, -0.84, 1.14, k * 0.119, 0.396, 0.088, 0.106);
    tail.rotation.z = -0.34;
    tail.rotation.y = k * 0.19;
  }
  const jaw = new T.Group();
  face.add(jaw);
  jaw.position.set(0.215, -0.085, 0);
  part(face, bill, 0.385, -0.026, 0, 0.297, 0.097, 0.163).rotation.z = -0.145;
  part(face, bill, 0.284, 0.012, 0, 0.138, 0.129, 0.157);
  part(jaw, lip, 0.218, -0.002, 0, 0.223, 0.023, 0.147);
  part(jaw, feet, 0.213, -0.036, 0, 0.225, 0.048, 0.144);
  const drop = part(
    face,
    material(0x349bfa, 0.16),
    0.61,
    -0.206,
    0,
    0.061,
    0.097,
    0.061,
  );
  const sides = [-1, 1].map((sign) => {
    const eye = part(
      face,
      dark,
      0.153,
      0.048,
      sign * 0.251,
      0.058,
      0.065,
      0.04,
    );
    const shine = part(
      face,
      glint,
      0.167,
      0.072,
      sign * 0.285,
      0.014,
      0.014,
      0.009,
    );
    part(
      face,
      lip,
      0.382,
      0.032,
      sign * 0.118,
      0.036,
      0.012,
      0.012,
    ).rotation.z = -0.17;
    const panel = new T.Group();
    panel.position.set(0.17, 1.045, sign * 0.428);
    body.add(panel);
    part(panel, wing, -0.31, -0.022, 0, 0.56, 0.33, 0.17).rotation.z = -0.12;
    for (let i = 0; i < 4; i++) {
      const plume = part(
        panel,
        feather,
        -0.785 + i * 0.096,
        0.114 - i * 0.074,
        sign * (0.035 + 0.029 * i),
        0.335,
        0.085,
        0.082,
      );
      plume.rotation.z = -0.24 + i * 0.046;
    }
    for (let i = 0; i < 3; i++) {
      part(
        panel,
        wing,
        -0.555 + i * 0.13,
        0.035 - i * 0.065,
        sign * 0.137,
        0.23,
        0.093,
        0.066,
      ).rotation.z = -0.24;
    }
    const leg = part(
      root,
      feet,
      0,
      0,
      sign * 0.196,
      0.059,
      0.3,
      0.059,
      new T.CylinderGeometry(0.93, 1, 2, 20),
    );
    const foot = new T.Group();
    root.add(foot);
    part(foot, feet, 0.121, 0.035, 0, 0.216, 0.054, 0.139);
    for (const toe of [-1, 0, 1]) {
      const web = part(
        foot,
        feet,
        0.176,
        0.032,
        toe * 0.09,
        0.186,
        0.04,
        0.056,
      );
      web.rotation.y = -toe * 0.36;
    }
    return { eye, shine, panel, leg, foot, sign };
  });
  function draw(clip: GooseAnimationKey, frame: number, angle = 0) {
    // Interpolate the very same key poses used to bake the PNG.
    function sample(action: GooseAnimationKey, values: number[]) {
      if (clip !== action) return 0;
      const i = Math.floor(frame) % values.length,
        u = frame % 1;
      return T.MathUtils.lerp(
        values[i],
        values[(i + 1) % values.length],
        u * u * (3 - 2 * u),
      );
    }
    const walk = clip === "walk" ? (frame * Math.PI) / 4 : 0;
    const stride = Math.sin(walk),
      bob = Math.sin(walk) ** 2;
    const breath = sample("idle", [0, 1, 0.3, 0]),
      blink = sample("idle", [0, 0, 1, 0]);
    const turn = sample("turn", [0, 0.52, 1, 0]),
      inspect = sample("inspect", [0, 0.45, 1, 0]);
    const call = sample("honk", [0, -0.18, 1, 0.81, 0.28, 0]),
      sip = sample("hydrate", [0, 0.52, 1, 0.35, 0]),
      alert = sample("alert", [0, 1, 0.5, 0]);
    root.rotation.y = angle - 0.5 + turn * (Math.PI / 2 + 0.5) + stride * 0.085;
    body.position.y = 0.055 * bob + 0.028 * breath + 0.048 * alert;
    body.position.z = -0.047 * stride;
    const lean = 0.39 * inspect + 0.108 * sip + 0.04 * stride;
    const pitch = -0.5 * inspect + 0.26 * call - 0.31 * sip;
    const stretch =
      -0.18 * inspect -
      0.084 * sip +
      0.095 * call +
      0.094 * alert +
      0.01 * breath;
    skin.bend(lean, pitch, stretch);
    face.position.set(0.47 + lean, 2.53 + stretch, 0);
    face.rotation.z = pitch;
    jaw.rotation.z = -Math.max(0, call) * 0.43;
    drop.visible = sip > 0.15;
    drop.position.y = -0.18 - sip * 0.105;
    for (const { eye, shine, panel, leg, foot, sign } of sides) {
      eye.scale.y = 0.065 * (1 - 0.94 * blink);
      shine.visible = blink < 0.6;
      panel.rotation.z = -0.13 * alert + 0.055 * stride * sign;
      panel.rotation.y = sign * (0.04 + 0.47 * alert + 0.07 * call);
      const phase = walk + (sign === 1 ? 0 : Math.PI);
      const lift = Math.max(0, Math.sin(phase)) ** 2;
      const x = -0.054 - 0.205 * Math.cos(phase),
        y = 0.025 + 0.172 * lift;
      foot.position.set(x, y, sign * 0.196);
      foot.rotation.z = lift * 0.26;
      const dx = x + 0.05,
        dy = 0.613 + body.position.y - y;
      leg.position.set((x - 0.05) / 2, y + dy / 2, sign * 0.196);
      leg.scale.y = Math.hypot(dx, dy) / 2;
      leg.rotation.z = Math.atan2(dx, dy);
    }
    renderer.render(scene, camera);
  }
  function dispose() {
    scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    key.shadow.dispose();
    renderer.dispose();
  }
  return { draw, dispose, canvas };
}
