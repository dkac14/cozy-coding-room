/** Foreground sage-green chair back that overlaps the lower part of her tee. */
export function drawChair(pb, theme) {
  const ch = theme.chair;
  // Soft shadow on the desk/floor to the left of the chair
  pb.ellipse(206, 232, 28, 8, '#0b0814', 0.35);
  // Main backrest silhouette (rounded wing top-left, tall on the right)
  pb.poly(
    [
      [204, 240], [204, 190], [208, 176], [218, 166], [232, 166],
      [252, 174], [286, 176], [306, 170], [316, 176], [322, 194],
      [326, 240],
    ],
    ch.dark,
  );
  pb.poly(
    [
      [205, 240], [205, 190], [209, 177], [219, 167], [232, 167],
      [252, 175], [286, 177], [306, 171], [315, 177], [321, 195],
      [325, 240],
    ],
    ch.base,
  );
  // Left wing highlight + right wing shadow
  pb.poly(
    [
      [206, 225], [206, 191], [210, 178], [220, 169], [228, 169],
      [218, 180], [213, 196], [212, 225],
    ],
    ch.light,
  );
  pb.poly(
    [
      [300, 175], [310, 173], [316, 180], [321, 197], [324, 240],
      [312, 240], [310, 200], [306, 184],
    ],
    ch.shade,
  );
  // Inner cushion panel
  pb.poly(
    [
      [220, 240], [219, 198], [224, 186], [236, 182], [266, 186],
      [290, 190], [300, 200], [304, 240],
    ],
    ch.base,
  );
  pb.poly(
    [
      [220, 240], [219, 198], [224, 186], [232, 184], [228, 198], [228, 240],
    ],
    ch.light,
    0.8,
  );
  pb.poly(
    [
      [288, 190], [299, 199], [303, 240], [290, 240], [289, 208],
    ],
    ch.shade,
    0.9,
  );
  // Seam piping between wing and cushion
  pb.line(218, 188, 220, 240, ch.dark, 1, 0.8);
  pb.line(220, 186, 248, 181, ch.dark, 1, 0.8);
  pb.line(272, 186, 300, 198, ch.dark, 1, 0.8);
  pb.line(221, 186, 248, 181, ch.light, 1, 0.45);
  pb.line(273, 185, 300, 197, ch.light, 1, 0.35);
  // Top cushion highlight
  pb.line(209, 177, 219, 168, ch.light, 1, 0.9);
  pb.line(220, 168, 231, 168, '#ffffff', 1, 0.22);
  pb.line(233, 168, 250, 174, ch.light, 1, 0.7);
  // Tufting buttons + dimples
  const buttons = [[240, 208], [266, 204], [292, 206], [252, 224], [280, 224]];
  for (const [bx, by] of buttons) {
    pb.ellipse(bx + 1, by + 2, 4, 3, ch.dark, 0.6);
    pb.circle(bx, by, 2, ch.button);
    pb.px(bx - 1, by - 1, ch.light);
    pb.px(bx + 1, by + 1, ch.dark);
    // crease lines radiating from the button
    pb.px(bx - 3, by + 1, ch.seam);
    pb.px(bx + 3, by - 1, ch.seam);
    pb.px(bx, by + 4, ch.seam, 0.7);
  }
  // Soft crease curves
  pb.line(228, 214, 240, 208, ch.seam, 1, 0.45);
  pb.line(240, 208, 254, 204, ch.seam, 1, 0.4);
  pb.line(266, 204, 278, 210, ch.seam, 1, 0.4);
  pb.line(292, 206, 304, 220, ch.seam, 1, 0.45);
  // Lower shading toward the seat
  for (let y = 228; y < 240; y += 1) {
    for (let x = 204; x < 326; x += 1) {
      if (((x + y) & 1) === 0) pb.shade(x, y, ch.dark, 0.35);
    }
  }
  // Little fabric sheen on the top-left wing
  pb.px(212, 180, '#ffffff', 0.25);
  pb.px(213, 179, '#ffffff', 0.2);
  pb.px(218, 172, '#ffffff', 0.2);
}
