import { PixelBuffer, mix, hash01 } from '../canvas.js';
import { PAL } from '../palette.js';
import { drawStrokesPoster, drawSmallPrint } from '../sprites/gallery.js';
import { drawDogsPhoto } from '../sprites/dogs.js';
import { drawSnoopy, drawPsyduck, drawPiplup } from '../sprites/plushies.js';
import {
  SCREEN_W, WINDOW, LAMP, PLANT, NOTEBOOK, SHELF, SNOOPY, SCREEN_QUAD, KEYBOARD, MOUSE, MUG,
} from '../geometry.js';

const W = SCREEN_W;

function bilinear(q, u, v) {
  const [tl, tr, br, bl] = q;
  const topX = tl[0] + (tr[0] - tl[0]) * u;
  const topY = tl[1] + (tr[1] - tl[1]) * u;
  const botX = bl[0] + (br[0] - bl[0]) * u;
  const botY = bl[1] + (br[1] - bl[1]) * u;
  return [topX + (botX - topX) * v, topY + (botY - topY) * v];
}

function drawWall(pb, theme) {
  pb.gradient(0, 0, W, 156, [[0, theme.wall.top], [1, theme.wall.bottom]]);
  // Subtle wallpaper stripes and specks
  for (let x = 10; x < W; x += 24) {
    for (let y = 0; y < 150; y += 1) {
      if ((y + x) % 3 === 0) pb.px(x, y, theme.wall.light, 0.22);
    }
  }
  for (let i = 0; i < 120; i += 1) {
    const x = Math.floor(hash01(i, 3) * W);
    const y = Math.floor(hash01(i, 7) * 112);
    pb.px(x, y, theme.wall.light, 0.35);
  }
  // Darkening toward the desk line for grounding
  for (let y = 118; y < 150; y += 1) {
    const a = ((y - 118) / 32) * 0.28;
    for (let x = 0; x < W; x += 1) {
      if (((x + y) & 1) === 0) pb.shade(x, y, theme.wall.shadow, a);
    }
  }
}

function drawGallery(pb) {
  drawStrokesPoster(pb, 20, 16);
  drawSmallPrint(pb, 72, 18, 18, 24, 0);
  drawSmallPrint(pb, 94, 23, 16, 20, 1);
  drawSmallPrint(pb, 74, 46, 20, 18, 2);
  drawSmallPrint(pb, 98, 47, 18, 24, 3);
  drawDogsPhoto(pb, 146, 21);
  drawSmallPrint(pb, 204, 16, 20, 24, 4);
  drawSmallPrint(pb, 228, 21, 17, 22, 5);
  drawSmallPrint(pb, 250, 14, 20, 25, 6);
  drawSmallPrint(pb, 274, 26, 14, 20, 2);
  // Washi tape strip on a corner of the poster and one print
  pb.rect(27, 14, 8, 2, '#e8c9a0', 0.85);
  pb.rect(156, 19, 6, 2, '#d9a4a0', 0.85);
}

function drawShelf(pb, theme) {
  // Drop shadow on wall
  pb.rect(SHELF.x + 2, SHELF.y + SHELF.h, SHELF.w, 4, theme.wall.shadow, 0.35);
  // Books at right end of shelf
  const books = [
    [122, 97, 4, 15, '#b65e58', '#e08a7a', '#7b3d45'],
    [126, 100, 3, 12, '#54788a', '#86aebd', '#37525f'],
    [129, 95, 4, 17, '#d3a85e', '#f1cf88', '#95703a'],
    [133, 99, 4, 13, '#6d5b8d', '#9a86bd', '#493c63'],
  ];
  for (const [x, y, w, h, c, hi, sh] of books) {
    pb.rect(x, SHELF.y - h, w, h, c);
    pb.vline(x, SHELF.y - h, SHELF.y - 1, hi);
    pb.vline(x + w - 1, SHELF.y - h, SHELF.y - 1, sh);
    pb.rect(x, SHELF.y - h, w, 1, hi);
    pb.rect(x + 1, SHELF.y - h + 3, w - 2, 1, '#f3e3c0', 0.7);
  }
  // Plushies (feet on shelf top y = 112)
  drawPiplup(pb, 67, 86);
  drawPsyduck(pb, 89, 84);
  // Snoopy lives on the window sill, drawn after the window frame.
  // Shelf plank
  pb.rect(SHELF.x, SHELF.y, SHELF.w, SHELF.h, '#6d4a3a');
  pb.rect(SHELF.x, SHELF.y, SHELF.w, 1, '#a47658');
  pb.rect(SHELF.x, SHELF.y + 2, SHELF.w, 1, '#8a5f49');
  pb.rect(SHELF.x, SHELF.y + 4, SHELF.w, 1, '#3d2a2c');
  pb.vline(SHELF.x, SHELF.y, SHELF.y + 4, '#8a5f49');
  pb.vline(SHELF.x + SHELF.w - 1, SHELF.y, SHELF.y + 4, '#3d2a2c');
  // Brackets
  pb.poly([[SHELF.x + 6, SHELF.y + 5], [SHELF.x + 12, SHELF.y + 5], [SHELF.x + 6, SHELF.y + 11]], '#3d2a2c');
  pb.poly([[SHELF.x + SHELF.w - 7, SHELF.y + 5], [SHELF.x + SHELF.w - 13, SHELF.y + 5], [SHELF.x + SHELF.w - 7, SHELF.y + 11]], '#3d2a2c');
  // Contact shadows under plushies
  pb.rect(68, 111, 20, 1, '#2a1e2e', 0.5);
  pb.rect(91, 111, 24, 1, '#2a1e2e', 0.5);
}

function drawWindowFrame(pb, theme) {
  const { outer, sill } = WINDOW;
  const f = theme.window;
  // Outer frame (the view itself is painted dynamically each frame)
  pb.rect(outer.x, outer.y, outer.w, outer.h, f.frame);
  pb.rect(outer.x + 1, outer.y + 1, outer.w - 2, 2, f.frameHi);
  pb.rect(outer.x + 1, outer.y + 1, 2, outer.h - 2, f.frameHi);
  pb.rect(outer.x, outer.y + outer.h - 3, outer.w, 3, '#120f20');
  // Inner recess
  pb.frame(WINDOW.view.x - 1, WINDOW.view.y - 1, WINDOW.view.w + 2, WINDOW.view.h + 2, f.inner);
  // Sill shadow on wall
  pb.rect(sill.x + 4, sill.y + sill.h, sill.w, 5, theme.wall.shadow, 0.5);
  // Sill
  pb.rect(sill.x, sill.y, sill.w, sill.h, f.sill);
  pb.rect(sill.x, sill.y, sill.w, 1, f.sillHi);
  pb.rect(sill.x, sill.y + 1, sill.w, 2, mix(f.sill, f.sillHi, 0.35));
  pb.rect(sill.x, sill.y + 5, sill.w, 1, '#1d1628');
  pb.rect(sill.x, sill.y + 6, sill.w, 2, '#150f20');
  pb.rect(sill.x + 2, sill.y, 2, 3, f.sillHi);
}

/** Snoopy and the little succulent sit on the sill, in front of the curtains. */
export function drawSillDecor(pb) {
  drawSnoopy(pb, SNOOPY.x, SNOOPY.y);
  // Tiny succulent beside Snoopy on the sill
  const sx = 313;
  const sy = 132;
  pb.rect(sx, sy, 7, 4, '#8a5b49');
  pb.rect(sx, sy, 7, 1, '#b17b60');
  pb.rect(sx + 1, sy + 3, 5, 1, '#5b3a34');
  pb.ellipse(sx + 3, sy - 1, 4, 2, '#6f9163');
  pb.ellipse(sx + 1, sy - 2, 2, 2, '#89a878');
  pb.ellipse(sx + 5, sy - 2, 2, 2, '#547a59');
  pb.px(sx + 3, sy - 3, '#a8c28d');
}

function drawDesk(pb, theme) {
  const d = theme.desk;
  // Desk surface
  pb.poly([[0, 148], [W, 141], [W, 240], [0, 240]], d.top);
  // Dithered gradient toward the viewer
  for (let y = 150; y < 240; y += 1) {
    const t = (y - 150) / 90;
    for (let x = 0; x < W; x += 1) {
      const threshold = ((x & 3) + ((y & 3) << 2) + 0.5) / 16;
      if (t > threshold * 0.85) {
        const s = Math.min(1, t);
        pb.px(x, y, mix(d.top, d.mid, s));
      }
      if (t > 0.72 && threshold > 0.55) pb.px(x, y, mix(d.mid, d.dark, 0.45));
    }
  }
  // Wood grain streaks (subtle)
  for (let i = 0; i < 26; i += 1) {
    const y = 158 + Math.floor(hash01(i, 11) * 78);
    const x = Math.floor(hash01(i, 17) * W);
    const len = 12 + Math.floor(hash01(i, 23) * 34);
    for (let k = 0; k < len; k += 1) {
      pb.px(x + k, y, d.dark, 0.33);
      if (k % 3 === 0) pb.px(x + k, y + 1, d.highlight, 0.22);
    }
  }
  // Back edge highlight (desk lip)
  for (let x = 0; x < W; x += 1) {
    const y = Math.round(148 + ((141 - 148) * x) / W);
    pb.px(x, y, d.edge);
    pb.px(x, y + 1, d.highlight);
    pb.px(x, y + 2, mix(d.highlight, d.top, 0.5));
    pb.px(x, y + 3, d.dark, 0.65);
  }
  // Back-edge contact shadow on the wall/desk seam
  for (let x = 0; x < 290; x += 1) {
    const y = Math.round(148 + ((141 - 148) * x) / W);
    for (let k = 1; k <= 3; k += 1) {
      if (((x + k) & 1) === 0) pb.px(x, y - k, theme.wall.shadow, 0.25);
    }
  }
}

function drawLeaf(pb, baseX, baseY, tipX, tipY, width, color, hi, shade) {
  const dx = tipX - baseX;
  const dy = tipY - baseY;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len;
  const ny = dx / len;
  const mx = baseX + dx * 0.52;
  const my = baseY + dy * 0.52;
  pb.poly(
    [
      [baseX, baseY],
      [mx + nx * width, my + ny * width],
      [tipX, tipY],
      [mx - nx * width, my - ny * width],
    ],
    color,
  );
  pb.line(baseX, baseY, tipX, tipY, hi, 1);
  pb.line(baseX + nx * width * 0.5, baseY + ny * width * 0.5, tipX, tipY, shade, 1);
}

function drawPlant(pb, theme) {
  const { potX, potY, potW, potH } = PLANT;
  // Shadow on desk
  pb.ellipse(potX + potW / 2 + 4, potY + potH + 1, 17, 4, theme.desk.dark, 0.55);
  // Back leaves first
  const backLeaves = [
    [21, 188, 44, 172, 4, '#3d5e4a', '#557a5c', '#2b463a'],
    [21, 188, 40, 152, 5, '#355443', '#4e7358', '#243d34'],
    [21, 188, 4, 162, 5, '#3a5c48', '#578063', '#274237'],
    [21, 188, 2, 182, 4, '#416650', '#5f8a69', '#2d4a3c'],
  ];
  for (const leaf of backLeaves) drawLeaf(pb, ...leaf);
  // Stems
  pb.line(21, 188, 17, 170, '#2f4838', 1);
  pb.line(21, 188, 27, 166, '#2f4838', 1);
  pb.line(21, 188, 12, 162, '#2f4838', 1);
  pb.line(21, 188, 34, 170, '#2f4838', 1);
  // Front leaves
  const frontLeaves = [
    [21, 188, 13, 150, 5, '#4c7157', '#6f9470', '#345040'],
    [21, 188, 31, 158, 5, '#557b5f', '#7aa17d', '#3b5a47'],
    [21, 188, 36, 182, 3, '#5b8265', '#82a886', '#3f604b'],
  ];
  for (const leaf of frontLeaves) drawLeaf(pb, ...leaf);
  // Leaf veins
  pb.line(21, 188, 15, 161, '#85a987', 1, 0.6);
  pb.line(21, 188, 29, 166, '#8fb391', 1, 0.5);
  // Pot
  pb.poly(
    [
      [potX + 2, potY],
      [potX + potW - 2, potY],
      [potX + potW - 4, potY + potH - 2],
      [potX + 4, potY + potH - 2],
    ],
    '#a3614d',
  );
  pb.rect(potX + 6, potY + 2, 4, potH - 6, '#c07a5e');
  pb.rect(potX + potW - 8, potY + 2, 4, potH - 6, '#7c463c');
  pb.rect(potX + 3, potY + potH - 4, potW - 6, 2, '#5e3534');
  // Rim
  pb.rect(potX, potY - 2, potW, 5, '#b57259');
  pb.rect(potX, potY - 2, potW, 1, '#d59270');
  pb.rect(potX + 1, potY + 2, potW - 2, 1, '#7c463c');
  pb.rect(potX + 2, potY - 2, 2, 5, '#d59270');
  // Soil
  pb.rect(potX + 3, potY - 3, potW - 6, 2, '#3a2730');
}

function drawLamp(pb, theme) {
  const l = theme.lamp;
  const cx = LAMP.cx;
  // Desk shadow
  pb.ellipse(cx + 7, 160, 17, 4, theme.desk.dark, 0.5);
  // Base
  pb.ellipse(cx, 159, 15, 4, '#1e1828');
  pb.ellipse(cx, 158, 14, 3, l.base);
  pb.ellipse(cx - 3, 157, 8, 2, mix(l.base, '#ffffff', 0.2));
  // Stem (slightly bent)
  pb.line(cx + 1, 138, cx + 1, 150, l.stem, 2);
  pb.line(cx, 150, cx - 1, 157, l.stem, 2);
  pb.vline(cx - 1, 139, 156, mix(l.stem, '#ffffff', 0.3));
  // Joint
  pb.circle(cx + 1, 148, 2, mix(l.stem, '#ffffff', 0.18));
  pb.px(cx, 148, '#2a2030');
  // Bulb peeking under the shade (glow drawn in lighting layer)
  if (l.on) {
    pb.ellipse(cx + 1, 138, 6, 2, '#ffe9b0');
    pb.ellipse(cx + 1, 139, 4, 2, '#fff7dc');
  }
  // Shade
  const topL = cx - 7;
  const topR = cx + 9;
  const botL = cx - 16;
  const botR = cx + 18;
  pb.poly([[topL, 118], [topR, 118], [botR, 138], [botL, 138]], l.shade);
  pb.poly([[topL + 1, 119], [topL + 6, 119], [botL + 4, 137], [botL + 1, 137]], l.shadeHi);
  pb.poly([[topR - 4, 119], [topR - 1, 119], [botR - 2, 137], [botR - 6, 137]], l.shadeDark);
  // Shade ribs
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 4;
    pb.line(topL + (topR - topL) * t, 120, botL + (botR - botL) * t, 137, l.shadeDark, 1, 0.45);
  }
  pb.hline(botL, botR, 138, l.shadeDark);
  pb.hline(botL, botL + (botR - botL) * 0.45, 138, l.shadeHi);
  // Top cap
  pb.rect(topL - 1, 116, topR - topL + 2, 3, l.shadeDark);
  pb.rect(topL, 116, topR - topL, 1, l.shadeHi);
  pb.rect(topL, 117, topR - topL, 1, l.shade);
  // Small toggle on the base
  pb.px(cx + 8, 156, l.on ? '#ffe2a1' : '#3a2a38');
}

function drawNotebook(pb, theme) {
  const { x, y, w, h } = NOTEBOOK;
  // Cover behind pages
  pb.rect(x - 2, y - 1, w + 4, h + 2, '#3a2838');
  pb.rect(x - 1, y, w + 2, h + 1, '#5b3d50');
  // Pages (two halves)
  const leftW = 41;
  const rightW = w - leftW - 3;
  pb.rect(x, y, leftW, h, '#eadcc4');
  pb.rect(x + leftW + 3, y, rightW, h, '#f0e3cc');
  pb.rect(x, y, leftW, 1, '#fbf1dc');
  pb.rect(x + leftW + 3, y, rightW, 1, '#fdf5e4');
  // Page curvature shading near the spiral
  for (let yy = y; yy < y + h; yy += 1) {
    pb.vline(x + leftW - 2, yy, yy, '#cdbb9f', 0.8);
    pb.px(x + leftW - 1, yy, '#b9a58a');
    pb.vline(x + leftW + 4, yy, yy, '#d3c1a5', 0.7);
    pb.vline(x + leftW + 5, yy, yy, '#f7ecd8', 0.8);
    pb.px(x + w - 1, yy, '#c7b497');
  }
  // Handwritten lines (left page) and sketch boxes (right page)
  for (let row = 0; row < 5; row += 1) {
    const ly = y + 5 + row * 4;
    const ll = 20 + ((row * 7) % 13);
    for (let k = 0; k < ll; k += 1) {
      pb.px(x + 4 + k, ly + (k % 5 === 0 ? 1 : 0), '#6f5d6f', 0.7);
    }
    pb.px(x + 4 + ll, ly, '#8f6f8c', 0.7);
  }
  // Little code snippet on right page
  for (let row = 0; row < 4; row += 1) {
    const ly = y + 6 + row * 4;
    const indent = row === 1 || row === 2 ? 4 : 0;
    let cx = x + leftW + 8 + indent;
    const segments = [[8, '#6a7d9a'], [4, '#b27a6e']];
    for (const [len, c] of segments) {
      pb.rect(cx, ly, len, 1, c, 0.75);
      cx += len + 2;
    }
    if (row === 3) pb.rect(cx, ly, 9, 1, '#6a9a85', 0.8);
  }
  // Spiral binding
  for (let sy = y + 1; sy < y + h; sy += 4) {
    pb.rect(x + leftW, sy, 3, 2, '#2a2233');
    pb.px(x + leftW, sy, '#8f8499');
    pb.px(x + leftW + 2, sy + 1, '#15111d');
  }
  // Pen resting diagonally
  const penColor = '#7a6bb5';
  for (let i = 0; i < 40; i += 1) {
    const px = x + rightW + 2 - i;
    const py = y + 4 + Math.floor(i * 0.32);
    pb.px(px, py, i < 4 ? '#c9b9ff' : i > 34 ? '#2a2233' : penColor);
    pb.px(px, py + 1, '#4c407f');
  }
  pb.px(x + rightW - 38, y + 4, '#f5efe0');
}

function drawMug(pb, theme) {
  const { x, y, w, h } = MUG;
  const m = theme.mug;
  // Shadow
  pb.ellipse(x + w / 2 + 4, y + h, w * 0.8, 2, theme.desk.dark, 0.55);
  // Handle (behind body)
  pb.ellipseFrame(x + w, y + 6, 4, 5, '#1e1828');
  pb.ellipseFrame(x + w, y + 6, 3, 4, m.body);
  pb.ellipseFrame(x + w, y + 6, 2, 3, '#1e1828');
  // Body with rounded bottom
  pb.rect(x, y, w, h - 2, m.body);
  pb.rect(x + 1, y + h - 2, w - 2, 1, m.body);
  pb.rect(x + 2, y + h - 1, w - 4, 1, m.shade);
  // Shading
  pb.rect(x + 1, y + 2, 2, h - 5, m.hi);
  pb.rect(x + w - 3, y + 2, 3, h - 4, m.shade);
  // Cute decal (tiny lavender star)
  pb.px(x + 5, y + 5, '#8d7ac6');
  pb.px(x + 6, y + 5, '#b5a3e6');
  pb.px(x + 5, y + 6, '#6f5fa8');
  // Rim
  pb.ellipse(x + w / 2 - 0.5, y, w / 2, 2, '#1e1828');
  pb.ellipse(x + w / 2 - 0.5, y, w / 2 - 1, 1.4, m.hi);
  pb.ellipse(x + w / 2 - 0.5, y + 0.5, w / 2 - 2, 1, m.inside);
  pb.ellipse(x + w / 2 - 0.5, y + 0.6, w / 2 - 2.6, 0.7, m.coffee);
  pb.px(x + 4, y, '#ffffff');
}

function drawLaptopBody(pb, theme) {
  const l = theme.laptop;
  // Shadow on desk
  pb.ellipse(132, 157, 38, 6, theme.desk.dark, 0.5);
  // Screen bezel
  pb.poly(SCREEN_QUAD.bezel, '#171522');
  const inner = SCREEN_QUAD.inner;
  pb.poly(inner, theme.screen.bg);
  // Bezel highlights
  pb.line(SCREEN_QUAD.bezel[0][0] + 1, SCREEN_QUAD.bezel[0][1] + 1, SCREEN_QUAD.bezel[1][0] - 1, SCREEN_QUAD.bezel[1][1] + 1, l.shellHi, 1);
  pb.line(SCREEN_QUAD.bezel[0][0] + 1, SCREEN_QUAD.bezel[0][1] + 1, SCREEN_QUAD.bezel[3][0] + 2, SCREEN_QUAD.bezel[3][1] - 2, l.shellHi, 1);
  // Webcam dot + sleep LED
  pb.px(129, 115, '#30304a');
  pb.px(129, 116, '#1a1a2a');
  pb.px(101, 147, theme.laptop === undefined ? '#555' : '#5c6178');
  // Base / deck
  pb.poly([[100, 149], [158, 147], [168, 154], [108, 158]], l.shellDark);
  pb.poly([[102, 149], [157, 147], [163, 152], [109, 155]], l.shell);
  pb.line(102, 149, 157, 147, l.shellHi);
  // Hinge
  pb.line(105, 149, 155, 147, '#15131f', 2);
  // Keyboard deck dimples
  for (let i = 0; i < 8; i += 1) {
    pb.rect(112 + i * 6, 151 - Math.floor(i * 0.35), 4, 1, l.shellDark, 0.8);
  }
  // Tiny stickers on the lid side
  pb.rect(111, 152, 3, 2, '#d98b7a');
  pb.rect(116, 152, 2, 2, '#8d7ac6');
  // Rubber foot shadow
  pb.rect(112, 157, 48, 1, theme.desk.dark, 0.8);
}

function drawKeyboard(pb, theme) {
  const k = theme.keyboard;
  const q = [KEYBOARD.tl, KEYBOARD.tr, KEYBOARD.br, KEYBOARD.bl];
  // Shadow
  pb.poly(
    [
      [KEYBOARD.tl[0] + 2, KEYBOARD.tl[1] + 3],
      [KEYBOARD.tr[0] + 5, KEYBOARD.tr[1] + 3],
      [KEYBOARD.br[0] + 5, KEYBOARD.br[1] + 3],
      [KEYBOARD.bl[0] + 1, KEYBOARD.bl[1] + 3],
    ],
    theme.desk.dark,
    0.55,
  );
  // Plate / case: slightly inflated quad
  pb.poly(
    [
      [KEYBOARD.tl[0] - 2, KEYBOARD.tl[1] + 1],
      [KEYBOARD.tr[0] + 2, KEYBOARD.tr[1] - 2],
      [KEYBOARD.br[0] + 2, KEYBOARD.br[1] + 2],
      [KEYBOARD.bl[0] - 2, KEYBOARD.bl[1] + 1],
    ],
    k.bodyDark,
  );
  pb.poly(q, k.plate);
  // Side walls (purple case)
  pb.poly(
    [
      [KEYBOARD.bl[0] - 2, KEYBOARD.bl[1] + 1],
      [KEYBOARD.br[0] + 2, KEYBOARD.br[1] + 2],
      [KEYBOARD.br[0] + 2, KEYBOARD.br[1] + 5],
      [KEYBOARD.bl[0] - 2, KEYBOARD.bl[1] + 4],
    ],
    k.body,
  );
  pb.line(KEYBOARD.bl[0] - 1, KEYBOARD.bl[1] + 1, KEYBOARD.br[0] + 1, KEYBOARD.br[1] + 1, k.bodyHi);
  pb.line(KEYBOARD.bl[0] - 1, KEYBOARD.bl[1] + 4, KEYBOARD.br[0] + 1, KEYBOARD.br[1] + 4, k.bodyDark);
  // Key rows
  const rows = [0.14, 0.35, 0.56, 0.77];
  for (let r = 0; r < rows.length; r += 1) {
    const v = rows[r];
    const keyCount = r === 3 ? 8 : 11;
    for (let i = 0; i < keyCount; i += 1) {
      let u0;
      let u1;
      if (r === 3 && i === 4) {
        u0 = 0.36;
        u1 = 0.66;
      } else {
        const span = 0.84 / keyCount;
        u0 = 0.07 + i * span;
        u1 = u0 + span * 0.78;
      }
      const [x0, y0] = bilinear(q, u0, v);
      const [x1, y1] = bilinear(q, u1, v);
      const kw = Math.max(2, Math.round(x1 - x0));
      const ky = Math.round((y0 + y1) / 2);
      pb.rect(Math.round(x0), ky, kw, 2, k.keyShade);
      pb.rect(Math.round(x0), ky, kw, 1, k.key);
      pb.px(Math.round(x0), ky, k.keyHi);
      if (kw >= 4) pb.px(Math.round(x0) + 1, ky, k.keyHi, 0.6);
    }
  }
  // Case front lip highlight
  pb.line(KEYBOARD.bl[0] + 2, KEYBOARD.bl[1] - 1, KEYBOARD.br[0] - 2, KEYBOARD.br[1] - 1, k.bodyHi);
}

function drawMouse(pb, theme) {
  const m = theme.mouse;
  const { cx, cy, rx, ry, pad } = MOUSE;
  // Mouse pad
  pb.poly(
    [
      [pad[0] + 3, pad[1] + 1],
      [pad[0] + pad[2] - 2, pad[1] - 1],
      [pad[0] + pad[2] + 2, pad[1] + pad[3] - 4],
      [pad[0] - 2, pad[1] + pad[3]],
    ],
    '#231c36',
  );
  pb.poly(
    [
      [pad[0] + 4, pad[1] + 2],
      [pad[0] + pad[2] - 2, pad[1]],
      [pad[0] + pad[2], pad[1] + pad[3] - 5],
      [pad[0], pad[1] + pad[3] - 1],
    ],
    '#33294e',
  );
  pb.line(pad[0] + 4, pad[1] + 2, pad[0] + pad[2] - 2, pad[1], '#5e4a8c', 1);
  pb.line(pad[0] + pad[2] - 1, pad[1] + 3, pad[0] + pad[2] - 2, pad[1] + pad[3] - 6, '#8a6dbb', 1);
  // Shadow
  pb.ellipse(cx + 2, cy + ry - 1, rx + 1, 3, '#120e1e', 0.6);
  // Body (top view, slightly narrower at the back)
  pb.ellipse(cx, cy, rx + 1, ry + 1, '#171222');
  pb.ellipse(cx, cy, rx, ry, m.body);
  pb.ellipse(cx - 1, cy - 1, rx - 1, ry - 2, m.body);
  // Button split
  pb.vline(cx, cy - ry + 1, cy - 2, m.bodyDark);
  pb.line(cx - rx + 2, cy - 2, cx + rx - 2, cy - 2, m.bodyDark);
  // Highlight
  pb.rect(cx - rx + 2, cy - ry + 3, 1, 3, m.bodyHi);
  pb.px(cx - rx + 3, cy - ry + 2, m.bodyHi);
  // Scroll wheel
  pb.rect(cx - 1, cy - 5, 2, 3, m.bodyDark);
  pb.px(cx, cy - 5, m.bodyHi);
  // LED strip and logo dot
  pb.rect(cx - 3, cy + 3, 6, 1, m.bodyDark);
  pb.rect(cx - 2, cy + 3, 4, 1, m.led > 0.05 ? m.ledColor : m.bodyDark);
}

/** Static parts of the coffee mug that do not change with steam. */
export function drawDeskProps(pb, theme) {
  drawPlant(pb, theme);
  drawLamp(pb, theme);
  drawNotebook(pb, theme);
  drawLaptopBody(pb, theme);
  drawKeyboard(pb, theme);
  drawMouse(pb, theme);
  drawMug(pb, theme);
}

/**
 * Fixed background layer for a state: wall, gallery, shelf, window frame,
 * desk, props and plushies. Dynamic elements (sky, screen, character, chair,
 * curtains, lights) are drawn over it for every frame.
 */
export function buildStaticBase(theme) {
  const pb = new PixelBuffer(W, 240);
  drawWall(pb, theme);
  drawGallery(pb, theme);
  drawShelf(pb, theme, false);
  drawWindowFrame(pb, theme);
  drawDesk(pb, theme);
  drawDeskProps(pb, theme);
  return pb;
}

export { drawWindowFrame, drawMouse, drawMug, drawLaptopBody, drawKeyboard, drawLamp };
