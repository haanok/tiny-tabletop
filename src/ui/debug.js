import GUI from 'lil-gui';

export function createDebugUI({ fx, lights }) {
  const gui = new GUI({ title: 'Look & feel' });
  gui.close();

  const lens = gui.addFolder('Tilt-shift');
  lens.add(fx.params, 'autoFocus').name('focus follows hero');
  lens.add(fx.params, 'focusY', 0, 1, 0.001).name('focus line').listen();
  lens.add(fx.params, 'band', 0, 0.3, 0.001).name('sharp band');
  lens.add(fx.params, 'falloff', 0.02, 0.8, 0.001).name('falloff');
  lens.add(fx.params, 'blur', 0, 8, 0.01).name('blur strength');

  const grade = gui.addFolder('Grade');
  grade.add(fx.params, 'saturation', 0, 2, 0.01);
  grade.add(fx.params, 'contrast', 0.6, 1.6, 0.01);
  grade.add(fx.params, 'vignette', 0, 1, 0.01);
  grade.add(fx.params, 'tint', 0, 1, 0.01);
  grade.add(fx.params, 'grain', 0, 0.15, 0.005);
  grade.add(fx.params, 'bloom', 0, 2, 0.01);
  grade.close();

  const ao = gui.addFolder('Ambient occlusion');
  ao.add(fx.params, 'ao').name('enabled');
  ao.add(fx.params, 'aoStrength', 0, 2, 0.01).name('strength');
  ao.close();

  const light = gui.addFolder('Lights');
  light.add(lights.key, 'intensity', 0, 3, 0.01).name('moon / key').listen();
  light.add(lights.hemi, 'intensity', 0, 2, 0.01).name('ambient').listen();
  light.close();

  return gui;
}
