import test from 'node:test';
import assert from 'node:assert/strict';
import { SceneRenderer, FRAME_WIDTH, FRAME_HEIGHT } from '../src/scene/renderer.js';
import { THEMES, getTheme } from '../src/scene/themes.js';

function frameDiff(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i += 4) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
  }
  return sum / ((a.length / 4) * 3);
}

test('hay cuatro temas completos con los estados de actividad esperados', () => {
  assert.deepEqual(Object.keys(THEMES).map(Number), [0, 1, 2, 3]);
  assert.deepEqual([0, 1, 2, 3].map((s) => getTheme(s).name), ['Resting', 'Casual Coding', 'Focus Mode', 'Deep Coding']);
  assert.deepEqual([0, 1, 2, 3].map((s) => getTheme(s).screen.mode), ['off', 'editor', 'focus', 'deep']);
  // Velocidades de scroll pedidas: 0.5 / 1.0 / 1.5 px por fotograma.
  assert.deepEqual([1, 2, 3].map((s) => getTheme(s).anim.scroll), [0.5, 1, 1.5]);
  // Reposo: sin tecleo, lámpara apagada y pantalla apagada.
  assert.equal(getTheme(0).anim.typing.length, 0);
  assert.equal(getTheme(0).lamp.on, false);
  assert.equal(getTheme(0).screen.mode, 'off');
  // Los estados activos teclean; Focus y Deep encienden la lámpara.
  for (const state of [1, 2, 3]) assert.ok(getTheme(state).anim.typing.length > 0);
  assert.equal(getTheme(1).lamp.on, false);
  assert.equal(getTheme(2).lamp.on, true);
  assert.equal(getTheme(3).lamp.on, true);
  assert.throws(() => getTheme(4), /Estado visual inválido/);
});

test('renderFrame devuelve RGBA determinista del tamaño interno y envuelve los índices', () => {
  const renderer = new SceneRenderer(getTheme(2), { frameCount: 24 });
  const a = renderer.renderFrame(5);
  const b = renderer.renderFrame(5);
  assert.equal(a.width, FRAME_WIDTH);
  assert.equal(a.height, FRAME_HEIGHT);
  assert.equal(a.data.length, FRAME_WIDTH * FRAME_HEIGHT * 4);
  assert.deepEqual(a.data, b.data, 'el mismo fotograma debe ser idéntico');

  let opaque = true;
  for (let i = 3; i < a.data.length; i += 4) {
    if (a.data[i] !== 255) {
      opaque = false;
      break;
    }
  }
  assert.ok(opaque, 'todos los píxeles deben ser opacos');

  assert.deepEqual(renderer.renderFrame(24).data, renderer.renderFrame(0).data);
  assert.deepEqual(renderer.renderFrame(-1).data, renderer.renderFrame(23).data);
});

test('el bucle es continuo: el salto del fotograma final al inicial es como cualquier otro', () => {
  for (const state of [0, 1, 2, 3]) {
    const frameCount = 24;
    const renderer = new SceneRenderer(getTheme(state), { frameCount });
    const frames = renderer.renderAll();
    assert.equal(frames.length, frameCount);
    const diffs = frames.map((frame, i) => frameDiff(frame, frames[(i + 1) % frameCount]));
    const seam = diffs[frameCount - 1];
    const interior = diffs.slice(0, -1);
    const maxInterior = Math.max(...interior);
    assert.ok(seam <= maxInterior * 1.05 + 0.02, `estado ${state}: salto del cierre ${seam.toFixed(3)} vs máximo interior ${maxInterior.toFixed(3)}`);
    assert.ok(Math.max(...diffs) > 0.05, `el estado ${state} debería animarse`);
  }
});

test('los cuatro estados producen escenas visiblemente distintas', () => {
  const frames = [0, 1, 2, 3].map((state) => new SceneRenderer(getTheme(state), { frameCount: 12 }).renderFrame(0).data);
  for (let i = 0; i < frames.length; i += 1) {
    for (let j = i + 1; j < frames.length; j += 1) {
      const diff = frameDiff(frames[i], frames[j]);
      assert.ok(diff > 2, `estados ${i} y ${j} demasiado parecidos (${diff.toFixed(2)})`);
    }
  }
});

test('la pantalla va de apagada a editor, focus y deep (más píxeles azules luminosos)', () => {
  // Margen de la pantalla del portátil: en reposo es oscuro; los estados activos
  // muestran cada vez más contenido azul luminoso.
  const stats = (state) => {
    const pb = new SceneRenderer(getTheme(state), { frameCount: 12 }).renderFrame(0);
    let sum = 0;
    let blue = 0;
    let count = 0;
    for (let y = 94; y <= 130; y += 1) {
      for (let x = 62; x <= 108; x += 1) {
        const i = (y * pb.width + x) * 4;
        sum += pb.data[i] + pb.data[i + 1] + pb.data[i + 2];
        count += 3;
        if (pb.data[i + 2] > pb.data[i] + 30) blue += 1;
      }
    }
    return { brightness: sum / count, blue };
  };
  const [s0, s1, s2, s3] = [0, 1, 2, 3].map(stats);
  assert.equal(s0.blue, 0, 'la pantalla apagada no debe tener píxeles azulados de código');
  assert.ok(s1.brightness > s0.brightness, 'el editor debe iluminar más que la pantalla apagada');
  assert.ok(s2.brightness > s0.brightness, 'focus debe iluminar más que la pantalla apagada');
  assert.ok(s3.brightness > s0.brightness, 'deep debe iluminar más que la pantalla apagada');
  assert.ok(s1.blue > s0.blue && s2.blue > s1.blue && s3.blue > s2.blue, `píxeles azules: ${[s0, s1, s2, s3].map((s) => s.blue).join(' < ')}`);
});

test('las poses se limitan al personaje y el reposo no pulsa las teclas',()=>{
  function crop(p,x,y,w,h){
    const rows=[];
    for(let j=y;j<y+h;j++)rows.push(p.data.slice(4*(360*j+x),4*(360*j+x+w)));
    return rows;
  }
  for(const state of [0,1,2,3]){
    const r=new SceneRenderer(state);
    const base=r.renderFrame(0);
    for(let t=1;t<60;t++){
      const frame=r.renderFrame(t);
      assert.deepEqual(crop(frame,13,24,37,32),crop(base,13,24,37,32));
      if(state===0)assert.deepEqual(crop(frame,110,175,25,16),crop(base,110,175,25,16));
    }
    if(state>=2)assert.notDeepEqual(crop(base,145,164,22,12),crop(r.renderFrame(12),145,164,22,12));
  }
});
