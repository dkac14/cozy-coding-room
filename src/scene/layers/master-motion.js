import { anyFrame } from '../canvas.js';

// Cada zona tiene un núcleo que se desplaza y un borde inmóvil que ancla la
// textura a la pose original. Todo se muestrea del maestro, sin suavizar píxeles.
function moveRegion(pb, original, cx, cy, rx, ry, dx, dy) {
  const left = Math.max(0, cx - rx);
  const right = Math.min(pb.width - 1, cx + rx);
  const top = Math.max(0, cy - ry);
  const bottom = Math.min(pb.height - 1, cy + ry);
  const pixels = pb.data;
  for (let y = top; y <= bottom; y += 1) {
    for (let x = left; x <= right; x += 1) {
      const distance = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      if (distance >= 1) continue;
      const falloff = 1 - distance;
      const weight = falloff * falloff * (3 - 2 * falloff);
      const sx = Math.max(0, Math.min(pb.width - 1, x - Math.round(dx * weight)));
      const sy = Math.max(0, Math.min(pb.height - 1, y - Math.round(dy * weight)));
      if (sx === x && sy === y) continue;
      const target = (y * pb.width + x) * 4;
      const sample = (sy * pb.width + sx) * 4;
      pixels[target] = original[sample];
      pixels[target + 1] = original[sample + 1];
      pixels[target + 2] = original[sample + 2];
    }
  }
}

function keyStroke(frame, ranges) {
  const range = ranges.find(([start, end]) => frame >= start && frame < end);
  if (!range) return { lift: 0, press: 0, finger: 0 };
  const elapsed = frame - range[0];
  const remaining = range[1] - frame;
  const gain = Math.min(1, (elapsed + 1) / 2, remaining / 2);
  // Levantar → bajar → liberar, alternando dos grupos de dedos.
  const stroke = elapsed % 5;
  return {
    lift: (stroke === 0 ? 0.5 : stroke === 1 ? 1 : 0) * gain,
    press: (stroke === 2 ? 1 : stroke === 3 ? 0.5 : 0) * gain,
    finger: Math.floor(elapsed / 5) % 2,
  };
}

export function animateRoomGeometry(pb, original, theme, frame, frameCount) {
  const phase = (frame / frameCount) * Math.PI * 2;
  const breath = Math.sin(phase * 2);
  const lean = Math.sin(phase);

  // La ventana y la maceta quedan ancladas: solo se desplazan nubes y hojas.
  moveRegion(pb, original, 331, 24, 27, 24, 4 * lean, 1.35 * breath);
  moveRegion(pb, original, 9, 56, 17, 13, 1.7 * lean, 1.1 * breath);
  moveRegion(pb, original, 32, 69, 17, 10, 2 * lean, -1.2 * breath);
  moveRegion(pb, original, 330, 111, 22, 10, 1.2 * breath, 0.8 * lean);

  // Nuca y camiseta: elevación leve del hombro, anclada al codo y al respaldo.
  moveRegion(pb, original, 230, 150, 22, 24, 1.15 * lean, -1.95 * breath);
  // Mechones exteriores, lejos del ojo y de las gafas.
  moveRegion(pb, original, 271, 55, 21, 25, 1.9 * lean, -1.6 * breath);
  moveRegion(pb, original, 187, 119, 14, 21, -1.65 * lean, 1.45 * breath);

  if (theme.id === 0) return;

  const tap = keyStroke(frame, theme.anim.typing);
  // Se dobla la parte de la mano encima de las teclas, con la muñeca como ancla.
  const fingerX = tap.finger === 0 ? 114 : 123;
  const fingerY = tap.finger === 0 ? 183 : 178;
  if (tap.lift || tap.press) {
    moveRegion(pb, original, fingerX, fingerY, 13, 9,
      0.65 * tap.press - 0.5 * tap.lift, 1.9 * tap.press - 3.25 * tap.lift);
  }

  if (theme.id >= 2) {
    const clicking = anyFrame(frame, theme.anim.typing);
    // El ratón acompaña el gesto de la mano. El antebrazo pierde el
    // desplazamiento gradualmente hasta llegar a la manga.
    const glide = Math.sin(phase * (theme.id === 3 ? 3 : 2));
    const click = clicking && frame % 7 === 3 ? 1 : 0;
    moveRegion(pb, original, 182, 166, 27, 13, 3.3 * glide, -1.65 * lean + click);
  }
}
