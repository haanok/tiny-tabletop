import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Points, PointsMaterial } from 'three';

const COUNT = 1800;
const SIZE = { x: 26, y: 9, z: 26 };

function flakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.6)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 32, 32);
  return new CanvasTexture(c);
}

/** Gentle snowfall in a box that follows the camera target. fade(on) eases it in/out. */
export function createSnow(scene) {
  const pos = new Float32Array(COUNT * 3);
  const drift = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    pos[i * 3] = (Math.random() - 0.5) * SIZE.x;
    pos[i * 3 + 1] = Math.random() * SIZE.y;
    pos[i * 3 + 2] = (Math.random() - 0.5) * SIZE.z;
    drift[i] = Math.random() * Math.PI * 2;
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3));
  const mat = new PointsMaterial({
    size: 0.07, map: flakeTexture(), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, color: '#dfe8ff',
  });
  const points = new Points(geo, mat);
  points.frustumCulled = false;
  scene.add(points);
  let on = true;
  let time = 0;

  return {
    fade(v) { on = v; },
    update(dt, center) {
      time += dt;
      mat.opacity += ((on ? 0.85 : 0) - mat.opacity) * Math.min(1, dt * 2);
      points.visible = mat.opacity > 0.01;
      if (!points.visible) return;
      points.position.set(center.x, -0.2, center.z);
      for (let i = 0; i < COUNT; i++) {
        const k = i * 3;
        pos[k + 1] -= dt * (0.35 + (i % 7) * 0.05);
        pos[k] += Math.sin(time * 0.7 + drift[i]) * dt * 0.12 + dt * 0.08;
        if (pos[k + 1] < 0) {
          pos[k + 1] += SIZE.y;
          pos[k] = (Math.random() - 0.5) * SIZE.x;
          pos[k + 2] = (Math.random() - 0.5) * SIZE.z;
        }
        if (pos[k] > SIZE.x / 2) pos[k] -= SIZE.x;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
