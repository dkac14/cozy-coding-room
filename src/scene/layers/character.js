import { anyFrame, wrap } from '../canvas.js';
import { MOUSE } from '../geometry.js';

/** 0 = espalda, 1 = giro parcial, 2 = perfil hacia el portátil. */
export function headTurnLevel(frame, anim) {
  const { halfIn, profile, halfOut } = anim.headTurn;
  if (anyFrame(frame, [profile])) return 2;
  return Number(anyFrame(frame, [halfIn, halfOut]));
}

// Coordenadas locales del sprite, respecto a la cabeza o al torso.
function localSprite(pb, x, y) {
  return {
    shape(points, color, alpha) {
      pb.poly(points.map(([u, v]) => [x + u, y + v]), color, alpha);
    },
    stroke(points, color, alpha) {
      for (let i = 1; i < points.length; i += 1) {
        const [u0, v0] = points[i - 1];
        const [u1, v1] = points[i];
        pb.line(x + u0, y + v0, x + u1, y + v1, color, 1, alpha);
      }
    },
    pixel(u, v, color, alpha) {
      pb.px(x + u, y + v, color, alpha);
    },
  };
}

function drawHairMass({ shape, stroke }, c, turn, sway) {
  const bun = 21 + turn;
  shape([[bun - 9, -19], [bun - 9, -27], [bun - 5, -32], [bun + 1, -34],
    [bun + 8, -32], [bun + 12, -27], [bun + 12, -22], [bun + 8, -17],
    [bun + 3, -15], [bun - 4, -16]], c.hairShade);
  shape([[bun - 7, -24], [bun - 4, -30], [bun + 2, -32], [bun + 8, -30],
    [bun + 10, -26], [bun + 9, -21], [bun + 5, -18], [bun - 2, -18]], c.hair);
  shape([[bun - 6, -22], [bun + 5, -21], [bun + 4, -16], [bun - 2, -13],
    [bun - 7, -17]], c.hair);
  stroke([[bun - 4, -24], [bun - 1, -28], [bun + 5, -29], [bun + 8, -27]], c.hairHi, 0.72);
  stroke([[bun, -22], [bun + 5, -24], [bun + 7, -27]], c.hairHi, 0.42);
  stroke([[bun + 4, -31], [bun + 6, -35], [bun + 10 + sway, -36]], c.hair, 0.9);

  // Silueta continua: coronilla, ondas largas y mechones a la altura de la nuca.
  shape([[-27, 3], [-28, -5], [-24, -14], [-17, -21], [-8, -25], [2, -26],
    [11, -24], [21, -19], [26, -13], [28, -5], [28, 4], [31, 12], [30, 19],
    [25, 23], [19, 22], [15, 26], [7, 26], [2, 23], [-4, 26], [-10, 24],
    [-13, 21], [-19, 23], [-24, 20], [-25, 15], [-28, 12]], c.hairShade);
  shape([[-26, 3], [-26, -6], [-22, -14], [-15, -20], [-6, -24], [2, -24],
    [11, -22], [19, -17], [25, -11], [26, -3], [26, 5], [29, 13], [28, 18],
    [24, 21], [19, 19], [14, 23], [8, 24], [3, 20], [-4, 23], [-9, 22],
    [-12, 18], [-19, 21], [-22, 18], [-23, 12], [-26, 10]], c.hair);

  shape([[-24, -6], [-20, -14], [-12, -19], [-4, -21], [-9, -16], [-17, -12],
    [-21, -6], [-22, 2], [-24, 4]], c.hairHi, 0.42);
  shape([[-4, -19], [1, -22], [9, -21], [17, -17], [22, -11], [24, -4],
    [19, -10], [12, -14], [5, -16]], c.hairHi, 0.32);
  stroke([[-23, -10], [-18, -16], [-11, -20], [-6, -21]], c.hairRim, 0.73);
  stroke([[-17, -11], [-12, -15], [-5, -17], [0, -21]], c.hairHi, 0.7);
  stroke([[3, -20], [10, -18], [16, -14], [19, -9]], c.hairHi, 0.65);
  stroke([[18, -14], [23, -8], [24, -1], [24, 4]], c.hairRim, 0.38);
  stroke([[-1, -14], [4, -8], [5, -2], [3, 5], [5, 12], [10, 17], [10, 21]], c.hairShade, 0.82);
  stroke([[7, -12], [12, -7], [14, -1], [13, 6], [16, 12], [21, 16]], c.hairHi, 0.52);
  stroke([[23, 4], [24, 10], [27, 15], [26, 18]], c.hairHi, 0.51);
  stroke([[12, 5], [10, 12], [13, 18], [12, 21]], c.hairShade);
  stroke([[24, -2], [29, 3], [31 + sway, 9], [30 + sway, 13]], c.hair, 0.88);
  stroke([[-16, -21], [-21, -22], [-26 + sway, -19], [-27 + sway, -16]], c.hair, 0.8);

  // Coletero lavanda y broche pequeño en el nacimiento del moño.
  stroke([[bun - 3, -18], [bun + 1, -17], [bun + 5, -18]], '#7d669a');
  stroke([[bun - 2, -18], [bun + 1, -17]], '#b8a0d0');
  shape([[15, -15], [16, -12], [19, -12], [17, -10], [18, -7],
    [15, -9], [12, -8], [13, -11], [11, -13], [14, -13]], '#bca5ce', 0.9);
}

function drawFace({ shape, stroke, pixel }, c, turn, blink) {
  // La nariz y la barbilla comparten una sola silueta; el giro revela la mejilla.
  shape([[-22, -12], [-14, -14], [-8, -10], [-6, -1], [-7, 9], [-10, 15],
    [-16, 19], [-22, 18], [-25, 16], [-27, 13], [-28, 10], [-31, 9],
    [-32, 7], [-29, 4], [-28, 0], [-27, -6]], c.skinDark);
  shape([[-22, -11], [-14, -13], [-8, -9], [-7, 1], [-8, 9], [-11, 15],
    [-16, 18], [-22, 17], [-25, 15], [-27, 11], [-27, 9], [-31, 8],
    [-31, 7], [-28, 4], [-27, 0], [-26, -5]], c.skin);
  shape([[-27, -3], [-22, -6], [-20, -2], [-21, 3], [-23, 7], [-27, 9],
    [-31, 8], [-30, 6], [-28, 4]], c.skinHi, 0.66);
  shape([[-23, 15], [-18, 15], [-13, 11], [-11, 5], [-8, 4], [-8, 10],
    [-11, 15], [-16, 18], [-22, 17]], c.skinShade, 0.75);
  stroke([[-27, 12], [-25, 12], [-24, 11]], c.skinDark, 0.85);

  const lensRight = [-21, -18, -15][turn];
  if (turn > 0) {
    shape([[-24, 9], [-20, 8], [lensRight, 9], [lensRight, 11], [-20, 12],
      [-23, 11]], c.freckle, 0.28);
    pixel(-24, 9, c.freckle);
    pixel(-21, 10, c.freckle);
    pixel(lensRight - 1, 9, c.freckle);
    stroke([[-26, 13], [-24, 14], [-21, 14]], c.skinHi, 0.48);
  }

  // Un solo ojo visible en perfil, con la pupila baja hacia el portátil.
  const eyeRight = lensRight - 2;
  if (blink) {
    stroke([[-26, 4], [-24, 5], [eyeRight, 4]], c.glasses);
  } else {
    shape([[-26, 2], [eyeRight, 1], [eyeRight, 4], [eyeRight - 1, 5],
      [-25, 5]], c.lensShine);
    stroke([[-26, 2], [-24, 1], [eyeRight, 1]], c.glasses);
    stroke([[-25, 2], [-25, 4]], c.glasses);
    if (turn > 0) stroke([[-24, 2], [-24, 5]], c.glasses);
    pixel(-25, 2, c.lensShine, 0.75);
  }
}

function drawFringeAndGlasses({ shape, stroke, pixel }, c, turn, sway) {
  const hairline = [-23, -17, -12][turn];
  if (turn < 2) {
    const lock = turn === 0 ? -23 : -15;
    shape([[lock, -11], [-5, -11], [-4, 18], [-12, 22], [-19, 20],
      [lock, 16], [lock + 2, 10], [lock + 1, 4]], c.hair);
  }
  // Del flequillo a la patilla: cubre más mejilla cuando se ve de espaldas.
  shape([[-26, -7], [-23, -15], [-15, -21], [-7, -22], [1, -15], [2, -6],
    [hairline + 9, 3], [hairline + 8, 10], [hairline + 5, 16], [hairline + 3, 20],
    [hairline, 19], [hairline + 2, 13], [hairline + 2, 6], [hairline, 1],
    [hairline - 1, -6], [-23, -4], [-27, 0]], c.hair);
  stroke([[-24, -8], [-20, -13], [-14, -17], [-9, -18]], c.hairHi, 0.72);
  stroke([[hairline + 1, -7], [hairline + 3, 1], [hairline + 5, 8],
    [hairline + 4, 14]], c.hairHi, 0.55);
  stroke([[hairline + 4, 11], [hairline + 3, 17], [hairline + 1 + sway, 21],
    [hairline - 1 + sway, 22]], c.hair);

  const right = [-21, -18, -15][turn];
  if (turn > 0) stroke([[-25, -3], [-22, -4], [right - 2, -3]], c.glasses, 0.78);
  shape([[-27, 0], [right - 1, -1], [right, 1], [right, 6], [right - 2, 8],
    [-26, 8], [-28, 6], [-28, 2]], c.lens, 0.14);
  stroke([[-27, 0], [right - 1, -1], [right, 1], [right, 6], [right - 2, 8],
    [-26, 8], [-28, 6], [-28, 2], [-27, 0]], c.glasses);
  stroke([[right, 1], [right + 4, 1], [right + 8, 3]], c.glasses);
  pixel(right - 1, 0, c.lensShine, 0.52);
  if (turn > 0) pixel(-27, 3, c.lensShine, 0.62);
}

function drawHead(pb, x, y, c, turn, blink, sway) {
  const sprite = localSprite(pb, x, y);
  sprite.shape([[-13, 10], [10, 12], [10, 19], [13, 24], [7, 29], [-5, 30],
    [-14, 26], [-17, 22], [-13, 18]], c.skinDark);
  sprite.shape([[-12, 12], [7, 15], [8, 21], [11, 24], [5, 27], [-5, 28],
    [-12, 25], [-15, 22]], c.skinShade);
  sprite.stroke([[-13, 21], [-11, 24], [-6, 26]], c.skin, 0.85);

  drawHairMass(sprite, c, turn, sway);
  // El rostro y el flequillo se desplazan juntos; la coronilla queda anclada.
  const face = localSprite(pb, x - turn, y);
  drawFace(face, c, turn, blink);
  drawFringeAndGlasses(face, c, turn, sway);
}

function drawForearm(pb, elbowX, elbowY, handX, handY, c) {
  pb.poly([[elbowX - 3, elbowY - 4], [elbowX + 3, elbowY - 3], [elbowX + 4, elbowY + 2],
    [elbowX, elbowY + 5], [handX + 1, handY + 2], [handX, handY - 2]], c.skinDark);
  pb.poly([[elbowX - 3, elbowY - 3], [elbowX + 2, elbowY - 2], [elbowX + 3, elbowY + 1],
    [elbowX - 1, elbowY + 4], [handX + 1, handY + 1], [handX + 1, handY - 1]], c.skin);
  pb.line(handX + 3, handY - 1, elbowX - 2, elbowY - 2, c.skinHi, 1, 0.68);
  pb.line(handX + 5, handY + 1, elbowX - 1, elbowY + 3, c.skinShade, 1, 0.8);
}

function drawHand(pb, x, y, c, pose, tap) {
  const { shape, pixel, stroke } = localSprite(pb, x, y);
  shape([[4, 0], [2, -3], [-2, -3], [-5, -1], [-7, 1], [-6, 2], [-3, 2],
    [-1, 4], [1, 3], [2, 2], [4, 2]], c.skinDark);
  shape([[4, 0], [2, -2], [-2, -2], [-5, -1], [-6, 1], [-3, 1],
    [-1, 3], [1, 2], [3, 1]], c.skin);
  stroke([[0, -2], [-3, -1], [-5, 0]], c.skinHi, 0.82);
  if (pose === 'type') {
    // Levanta un dedo cada vez; la muñeca se mantiene unida al antebrazo.
    for (let finger = 0; finger < 3; finger += 1) {
      pixel(-6 + finger, finger === tap ? 0 : 2, c.skin);
    }
  } else if (pose === 'mouse') {
    stroke([[-3, -2], [-5, -3]], c.skin);
    pixel(-5, -2, c.skinHi, 0.7);
  }
}

function drawShirt(pb, x, y, c) {
  const { shape, stroke } = localSprite(pb, x, y);
  shape([[-9, -4], [7, -5], [18, -1], [25, 5], [30, 16], [32, 31],
    [40, 59], [35, 73], [-24, 77], [-21, 52], [-18, 33], [-20, 17],
    [-17, 5]], c.teeDark);
  shape([[-9, -3], [7, -4], [18, 0], [24, 6], [29, 17], [31, 31], [39, 59],
    [34, 72], [-23, 76], [-20, 52], [-17, 32], [-19, 17], [-16, 5]], c.tee);
  shape([[17, 2], [24, 7], [29, 18], [31, 32], [38, 59], [34, 72], [18, 72],
    [22, 49], [16, 34], [20, 19]], c.teeShade, 0.75);
  shape([[-16, 6], [-9, 0], [4, -2], [17, 1], [16, 5], [4, 8], [-8, 11],
    [-17, 17]], c.teeHi, 0.62);
  shape([[-17, 37], [-7, 39], [-1, 48], [12, 57], [3, 56], [-10, 50],
    [-19, 49]], c.teeShade, 0.55);
  stroke([[20, 8], [23, 15], [23, 29], [27, 44], [27, 56]], c.teeHi, 0.45);
  stroke([[12, 26], [12, 36], [16, 46], [15, 51]], c.teeShade, 0.8);
  stroke([[-12, 49], [-7, 54], [2, 58]], c.teeHi, 0.52);
  stroke([[-10, 4], [-4, 8], [4, 9], [12, 7], [16, 4]], c.teeShade);
  stroke([[-9, 5], [-3, 9], [5, 10], [12, 8]], c.teeHi, 0.75);
}

function drawNearSleeve(pb, shoulderX, shoulderY, elbowX, elbowY, c) {
  pb.poly([[shoulderX - 5, shoulderY], [shoulderX + 4, shoulderY + 3],
    [shoulderX + 8, shoulderY + 11], [elbowX + 9, elbowY - 3], [elbowX + 4, elbowY + 2],
    [elbowX - 5, elbowY + 1], [elbowX - 11, elbowY - 4], [shoulderX - 14, shoulderY + 12],
    [shoulderX - 11, shoulderY + 5]], c.teeShade);
  pb.poly([[shoulderX - 5, shoulderY + 1], [shoulderX + 3, shoulderY + 4],
    [shoulderX + 5, shoulderY + 12], [elbowX + 6, elbowY - 3], [elbowX + 1, elbowY - 1],
    [elbowX - 6, elbowY - 2], [elbowX - 10, elbowY - 5],
    [shoulderX - 13, shoulderY + 12], [shoulderX - 10, shoulderY + 5]], c.tee);
  pb.line(shoulderX - 10, shoulderY + 6, elbowX - 8, elbowY - 9, c.teeHi, 1, 0.72);
  pb.line(elbowX - 8, elbowY - 4, elbowX + 4, elbowY - 2, c.teeHi, 1, 0.78);
  pb.line(elbowX - 6, elbowY - 1, elbowX + 4, elbowY + 1, c.teeDark, 1, 0.67);
}

export function drawCharacter(pb, frame, frameCount, theme) {
  const c = theme.character;
  const anim = theme.anim;
  const phase = (frame / frameCount) * Math.PI * 2;
  const bob = Math.round(0.75 * Math.sin(phase * 2));
  const sway = Math.round(Math.sin(phase * 2 + 0.8));
  const turn = headTurnLevel(frame, anim);
  const typing = anyFrame(frame, anim.typing);
  const leftTyping = typing && anim.leftTyping;
  const rightTyping = typing && anim.rightTyping;
  const resting = theme.id === 0;
  const tap = Math.floor(frame / 2) % 3;
  const leftX = resting ? 156 : 144;
  const leftY = resting ? 156 : 158 + Number(leftTyping && tap === 1);
  const reach = anim.rightTyping
    ? 0.44 * Number(rightTyping) +
      0.28 * Number(anyFrame(wrap(frame - 1, frameCount), anim.typing)) +
      0.28 * Number(anyFrame(wrap(frame + 1, frameCount), anim.typing))
    : 0;
  const rightX = resting ? 201 : MOUSE.cx + 2 - Math.round(20 * reach);
  const lift = reach > 0 && reach < 1 ? -3 : Number(rightTyping && tap === 2);
  const rightY = resting ? 170 : MOUSE.cy - 1 - Math.round(2 * reach) + lift;
  const nearElbowX = 222 - Math.round(7 * reach);
  const nearElbowY = 163 + bob;

  // Brazo lejano: por detrás del torso, con el puño sobre el codo.
  drawForearm(pb, 185, 151 + bob, leftX + 3, leftY, c);
  pb.poly([[217, 119 + bob], [224, 126 + bob], [216, 138 + bob], [194, 151 + bob],
    [188, 155 + bob], [183, 153 + bob], [180, 147 + bob], [192, 139 + bob],
    [204, 126 + bob]], c.teeShade);
  pb.poly([[217, 121 + bob], [221, 126 + bob], [213, 136 + bob], [190, 151 + bob],
    [186, 151 + bob], [183, 147 + bob], [194, 140 + bob], [206, 126 + bob]], c.tee);
  pb.line(184, 147 + bob, 188, 152 + bob, c.teeHi, 1, 0.82);
  drawHand(pb, leftX, leftY, c, leftTyping ? 'type' : 'rest', tap);

  drawShirt(pb, 234, 118 + bob, c);
  drawForearm(pb, nearElbowX, nearElbowY, rightX + 3, rightY, c);
  drawNearSleeve(pb, 232, 125 + bob, nearElbowX, nearElbowY, c);
  const rightPose = reach === 1 ? 'type' : reach === 0 && !resting ? 'mouse' : 'rest';
  drawHand(pb, rightX, rightY, c, rightPose, (tap + 1) % 3);
  drawHead(pb, 225 - Number(turn === 2), 91 + bob, c, turn, anyFrame(frame, anim.blink), sway);
}
