export const SCREEN_W = 360;
export const SCREEN_H = 240;

export const WINDOW = Object.freeze({
  outer: { x: 289, y: 14, w: 71, h: 123 },
  view: { x: 294, y: 19, w: 62, h: 112 },
  mullion: { vx: 322, vw: 4, hy: 75, hh: 4 },
  sill: { x: 282, y: 136, w: 78, h: 8 },
});

export const DESK_BACK_Y_LEFT = 148;
export const DESK_BACK_Y_RIGHT = 141;

export function deskBackY(x) {
  return DESK_BACK_Y_LEFT + ((DESK_BACK_Y_RIGHT - DESK_BACK_Y_LEFT) * x) / SCREEN_W;
}

export const LAMP = Object.freeze({ cx: 74, shadeTop: 118, shadeBottom: 138, baseY: 159, stemTop: 138 });
export const PLANT = Object.freeze({ potX: 8, potY: 188, potW: 26, potH: 24 });
export const NOTEBOOK = Object.freeze({ x: 18, y: 213, w: 88, h: 30 });
export const SHELF = Object.freeze({ x: 62, y: 112, w: 82, h: 5 });
export const SNOOPY = Object.freeze({ x: 327, y: 113 });

export const SCREEN_QUAD = Object.freeze({
  bezel: [[103, 112], [157, 115], [158, 147], [100, 149]],
  inner: [[107, 116], [153, 118], [154, 144], [104, 146]],
});

export const KEYBOARD = Object.freeze({
  tl: [121, 153],
  tr: [181, 150],
  br: [189, 173],
  bl: [113, 177],
});

export const MOUSE = Object.freeze({ cx: 194, cy: 165, rx: 6, ry: 8, pad: [183, 153, 24, 28] });
export const MUG = Object.freeze({ x: 162, y: 141, w: 13, h: 12, steamX: 168, steamY: 139 });

/** Clip a row of the screen quad: returns [xLeft, xRight] for a pixel row. */
export function quadRow(points, y) {
  const xs = [];
  for (let i = 0; i < points.length; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    if (y1 === y2) continue;
    if (y >= Math.min(y1, y2) && y < Math.max(y1, y2)) {
      xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
  }
  xs.sort((a, b) => a - b);
  return xs.length >= 2 ? [Math.round(xs[0]), Math.round(xs[1]) - 1] : null;
}
