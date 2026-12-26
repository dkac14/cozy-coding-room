import { PAL } from '../palette.js';

function oval(pb, cx, cy, rx, ry, fill, outline = null, thickness = 1) {
  if (outline) pb.ellipse(cx, cy, rx + thickness, ry + thickness, outline);
  pb.ellipse(cx, cy, rx, ry, fill);
}

/** Snoopy plush sitting on the window sill. Origin = top-left of a 28x24 box. */
export function drawSnoopy(pb, ox, oy) {
  const o = PAL.snoopyBlack;
  // Body
  oval(pb, ox + 16, oy + 16, 8, 6, PAL.snoopyWhite, o);
  pb.ellipse(ox + 19, oy + 19, 5, 3, PAL.snoopyShade);
  pb.ellipse(ox + 15, oy + 15, 5, 3, PAL.snoopyWhite);
  // Tail
  oval(pb, ox + 25, oy + 15, 2, 2, PAL.snoopyWhite, o);
  // Feet
  oval(pb, ox + 10, oy + 21, 4, 2, PAL.snoopyWhite, o);
  oval(pb, ox + 19, oy + 21, 4, 2, PAL.snoopyWhite, o);
  pb.px(ox + 8, oy + 22, PAL.snoopyShade);
  pb.px(ox + 17, oy + 22, PAL.snoopyShade);
  // Head
  oval(pb, ox + 10, oy + 10, 7, 6, PAL.snoopyWhite, o);
  pb.ellipse(ox + 12, oy + 12, 4, 3, PAL.snoopyShade);
  pb.ellipse(ox + 9, oy + 9, 5, 4, PAL.snoopyWhite);
  // Snout
  oval(pb, ox + 4, oy + 12, 4, 3, PAL.snoopyWhite, o);
  pb.ellipse(ox + 5, oy + 13, 2, 1, PAL.snoopyShade);
  pb.rect(ox + 1, oy + 11, 2, 2, o);
  pb.px(ox + 2, oy + 11, '#4a4058');
  // Eye
  pb.rect(ox + 8, oy + 9, 1, 2, o);
  // Ear (black, hanging)
  oval(pb, ox + 15, oy + 11, 3, 5, PAL.snoopyEar, o);
  pb.rect(ox + 14, oy + 12, 2, 3, '#2c2838');
  // Collar
  pb.rect(ox + 12, oy + 16, 6, 2, PAL.snoopyCollar);
  pb.px(ox + 16, oy + 17, '#9c3239');
  // Stitch highlight on head
  pb.px(ox + 7, oy + 5, '#ffffff');
  pb.px(ox + 8, oy + 4, '#ffffff');
}

/** Psyduck plush, front view. Origin = top-left of a 30x28 box. */
export function drawPsyduck(pb, ox, oy, bob = 0) {
  const o = PAL.psyduckOutline;
  const y = oy + bob;
  const x = ox;
  // Feet (cream, three toes each)
  oval(pb, x + 9, y + 25, 4, 2, PAL.psyduckBill, o);
  oval(pb, x + 20, y + 25, 4, 2, PAL.psyduckBill, o);
  pb.px(x + 7, y + 25, PAL.psyduckBillShade);
  pb.px(x + 11, y + 25, PAL.psyduckBillShade);
  pb.px(x + 18, y + 25, PAL.psyduckBillShade);
  pb.px(x + 22, y + 25, PAL.psyduckBillShade);
  // Body
  oval(pb, x + 14, y + 18, 9, 8, PAL.psyduckYellow, o);
  pb.ellipse(x + 17, y + 21, 6, 4, PAL.psyduckShade);
  pb.ellipse(x + 13, y + 18, 6, 5, PAL.psyduckYellow);
  pb.ellipse(x + 11, y + 17, 3, 3, PAL.psyduckHi);
  // Arms raised to the head (classic troubled Psyduck pose)
  oval(pb, x + 3, y + 12, 3, 6, PAL.psyduckYellow, o);
  oval(pb, x + 25, y + 12, 3, 6, PAL.psyduckYellow, o);
  pb.rect(x + 1, y + 9, 2, 2, PAL.psyduckHi);
  pb.rect(x + 25, y + 9, 2, 2, PAL.psyduckYellow);
  // Head
  oval(pb, x + 14, y + 10, 9, 7, PAL.psyduckYellow, o);
  pb.ellipse(x + 18, y + 12, 5, 4, PAL.psyduckShade);
  pb.ellipse(x + 14, y + 10, 8, 6, PAL.psyduckYellow);
  pb.ellipse(x + 10, y + 6, 4, 3, PAL.psyduckHi);
  // Hair sprout
  pb.rect(x + 12, y + 1, 2, 4, o);
  pb.rect(x + 16, y + 0, 2, 5, o);
  pb.rect(x + 19, y + 2, 2, 4, o);
  pb.px(x + 17, y + 1, PAL.psyduckYellow);
  // Eyes
  oval(pb, x + 8, y + 8, 3, 3, PAL.white, o);
  oval(pb, x + 18, y + 8, 3, 3, PAL.white, o);
  pb.rect(x + 8, y + 8, 1, 1, o);
  pb.rect(x + 17, y + 8, 1, 1, o);
  // Bill
  oval(pb, x + 13, y + 13, 6, 3, PAL.psyduckBill, o);
  pb.rect(x + 9, y + 15, 9, 1, PAL.psyduckBillShade);
  pb.px(x + 12, y + 12, o);
  pb.px(x + 15, y + 12, o);
  pb.rect(x + 10, y + 11, 2, 1, '#fff6cf');
  // Seam stitches
  pb.px(x + 14, y + 20, PAL.psyduckShade);
  pb.px(x + 13, y + 22, PAL.psyduckShade);
  pb.px(x + 15, y + 22, PAL.psyduckShade);
}

/** Piplup plush, front view. Origin = top-left of a 26x28 box. */
export function drawPiplup(pb, ox, oy, bob = 0) {
  const o = PAL.piplupOutline;
  const x = ox;
  const y = oy + bob;
  // Feet
  oval(pb, x + 8, y + 25, 4, 2, PAL.piplupYellow, o);
  oval(pb, x + 18, y + 25, 4, 2, PAL.piplupYellow, o);
  pb.rect(x + 5, y + 25, 2, 1, PAL.piplupYellowShade);
  pb.rect(x + 16, y + 25, 2, 1, PAL.piplupYellowShade);
  // Tail feathers
  oval(pb, x + 2, y + 19, 2, 3, PAL.piplupBlue, o);
  // Body
  oval(pb, x + 13, y + 19, 7, 7, PAL.piplupCyan, o);
  pb.ellipse(x + 16, y + 22, 4, 4, PAL.piplupCyanShade);
  pb.ellipse(x + 12, y + 19, 5, 5, PAL.piplupCyan);
  pb.ellipse(x + 10, y + 17, 3, 3, '#c4e6f6');
  // Wings
  oval(pb, x + 5, y + 19, 2, 4, PAL.piplupBlue, o);
  oval(pb, x + 21, y + 19, 2, 4, PAL.piplupBlueShade, o);
  // Head (dark blue hood)
  oval(pb, x + 13, y + 10, 9, 8, PAL.piplupBlue, o);
  pb.ellipse(x + 16, y + 8, 6, 5, PAL.piplupBlueHi);
  pb.ellipse(x + 14, y + 12, 8, 6, PAL.piplupBlue);
  // Face mask (cream)
  oval(pb, x + 9, y + 12, 4, 5, PAL.piplupCream, o);
  oval(pb, x + 17, y + 12, 4, 5, PAL.piplupCream, o);
  pb.rect(x + 11, y + 6, 4, 4, PAL.piplupCream);
  pb.rect(x + 12, y + 7, 2, 3, PAL.piplupBlue);
  pb.rect(x + 12, y + 12, 2, 4, PAL.piplupCream);
  // Eyes
  pb.ellipse(x + 8, y + 11, 1, 2, o);
  pb.ellipse(x + 17, y + 11, 1, 2, o);
  pb.px(x + 7, y + 10, PAL.white);
  pb.px(x + 16, y + 10, PAL.white);
  // Beak
  pb.rect(x + 12, y + 12, 3, 2, PAL.piplupYellow);
  pb.rect(x + 11, y + 13, 5, 1, PAL.piplupYellow);
  pb.px(x + 13, y + 14, PAL.piplupYellowShade);
  pb.px(x + 12, y + 12, '#ffe88a');
  // Inner hood shadow line
  pb.rect(x + 12, y + 17, 2, 1, PAL.piplupBlueShade);
}

/** Purple mechanical keyboard in perspective. Origin references the geometry below. */
export const KEYBOARD = Object.freeze({
  tl: [121, 153],
  tr: [181, 150],
  br: [189, 173],
  bl: [113, 177],
});

/** Purple mouse box around its center. */
export const MOUSE = Object.freeze({ x: 193, y: 164, rx: 6, ry: 8 });

/** Mug geometry. */
export const MUG = Object.freeze({ x: 162, y: 140, w: 13, h: 12 });
