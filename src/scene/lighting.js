import { Color, DirectionalLight, Fog, HemisphereLight } from 'three';

/**
 * Lighting moods per board environment. Interiors lean on their own candles and fires;
 * the key light stays on for shadows but turns warm and dim indoors.
 */
export const MOODS = {
  snow: { bg: '#0a0e16', fog: [14, 34], sky: '#6878a0', ground: '#1a1c24', hemi: 0.5, key: '#a8bce8', keyI: 1.25, fill: '#ff9a5a', fillI: 0.2, exposure: 1.0, snow: true },
  inn: { bg: '#0d0906', fog: [16, 36], sky: '#8a6a50', ground: '#24160e', hemi: 0.3, key: '#ffd0a0', keyI: 0.55, fill: '#ff8a4a', fillI: 0.25, exposure: 1.05, snow: false },
  tavern: { bg: '#0c0806', fog: [16, 36], sky: '#7a5a44', ground: '#1e120a', hemi: 0.26, key: '#ffc890', keyI: 0.5, fill: '#ff7a3a', fillI: 0.25, exposure: 1.05, snow: false },
  dungeon: { bg: '#07080a', fog: [14, 30], sky: '#4a5468', ground: '#14141a', hemi: 0.24, key: '#8a9ac0', keyI: 0.45, fill: '#ff8a4a', fillI: 0.12, exposure: 1.0, snow: false },
  cellar: { bg: '#050505', fog: [13, 28], sky: '#3a3e48', ground: '#100e0c', hemi: 0.14, key: '#7a86a8', keyI: 0.22, fill: '#ff8a4a', fillI: 0.08, exposure: 1.05, snow: false },
};

export function addLighting(scene, renderer) {
  scene.background = new Color(MOODS.snow.bg);
  scene.fog = new Fog(MOODS.snow.bg, ...MOODS.snow.fog);

  const hemi = new HemisphereLight(MOODS.snow.sky, MOODS.snow.ground, MOODS.snow.hemi);
  scene.add(hemi);

  const key = new DirectionalLight(MOODS.snow.key, MOODS.snow.keyI);
  key.position.set(5, 9, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -13;
  key.shadow.camera.right = 13;
  key.shadow.camera.top = 13;
  key.shadow.camera.bottom = -13;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 30;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const fill = new DirectionalLight(MOODS.snow.fill, MOODS.snow.fillI);
  fill.position.set(-6, 4, -5);
  scene.add(fill);

  // Current values, eased toward the target mood every frame.
  const cur = { bg: new Color(MOODS.snow.bg), sky: new Color(MOODS.snow.sky), ground: new Color(MOODS.snow.ground), key: new Color(MOODS.snow.key), fill: new Color(MOODS.snow.fill) };
  let target = MOODS.snow;
  const tc = { bg: new Color(), sky: new Color(), ground: new Color(), key: new Color(), fill: new Color() };

  function setMood(name, instant = false) {
    target = MOODS[name] ?? MOODS.snow;
    for (const k of Object.keys(tc)) tc[k].set(target[k]);
    if (instant) {
      for (const k of Object.keys(tc)) cur[k].copy(tc[k]);
      hemi.intensity = target.hemi;
      key.intensity = target.keyI;
      fill.intensity = target.fillI;
      renderer.toneMappingExposure = target.exposure;
      scene.fog.near = target.fog[0];
      scene.fog.far = target.fog[1];
    }
  }

  function update(dt) {
    const k = Math.min(1, dt * 2.5);
    for (const n of Object.keys(tc)) cur[n].lerp(tc[n], k);
    scene.background.copy(cur.bg);
    scene.fog.color.copy(cur.bg);
    hemi.color.copy(cur.sky);
    hemi.groundColor.copy(cur.ground);
    key.color.copy(cur.key);
    fill.color.copy(cur.fill);
    hemi.intensity += (target.hemi - hemi.intensity) * k;
    key.intensity += (target.keyI - key.intensity) * k;
    fill.intensity += (target.fillI - fill.intensity) * k;
    renderer.toneMappingExposure += (target.exposure - renderer.toneMappingExposure) * k;
    scene.fog.near += (target.fog[0] - scene.fog.near) * k;
    scene.fog.far += (target.fog[1] - scene.fog.far) * k;
  }

  return { hemi, key, fill, setMood, update, get mood() { return target; } };
}
