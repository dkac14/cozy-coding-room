import { createCanvas, loadImage } from '@napi-rs/canvas';
import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { deflateRawSync } from 'node:zlib';
import { HEIGHT, PixelBuffer, WIDTH } from './canvas.js';

// Las zonas se registran de atrás hacia delante. Cada píxel se asigna a la
// primera superficie visible; no se inventan píxeles detrás de las oclusiones.
const regions = [
  ['wall', []],
  ['window', [[277, 0], [360, 0], [360, 152], [276, 142]]],
  ['shelf', [[10, 0], [270, 0], [270, 20], [194, 18], [188, 74], [58, 88], [6, 68]]],
  ['desk', [[0, 139], [130, 143], [208, 129], [360, 155], [360, 240], [0, 240]]],
  ['laptop', [[43, 80], [112, 79], [124, 135], [162, 149], [159, 161], [80, 184], [56, 181], [55, 149]]],
  ['lampAndPlant', [[0, 38], [44, 42], [56, 116], [49, 135], [28, 181], [18, 213], [0, 213]]],
  ['peripherals', [[73, 176], [166, 156], [189, 158], [194, 175], [109, 206], [75, 202]]],
  ['chair', [[360, 143], [360, 240], [266, 240], [278, 191], [295, 159], [323, 146]]],
  ['character', [[173, 76], [196, 43], [238, 24], [292, 24], [299, 65], [295, 87],
    [301, 120], [291, 130], [303, 155], [276, 197], [264, 240], [127, 240],
    [155, 223], [111, 192], [110, 175], [129, 171], [147, 188], [183, 205],
    [191, 185], [206, 173], [180, 177], [166, 170], [167, 158], [183, 154],
    [205, 164], [221, 145], [215, 141], [181, 139], [172, 120], [160, 99]]],
];

const source = fileURLToPath(new URL('../../references/Violet Dusk Coding Nook.png', import.meta.url));
const image = await loadImage(source);
if (image.width * HEIGHT !== image.height * WIDTH) {
  throw new Error('La referencia debe tener una relación de aspecto 3:2.');
}
const context = createCanvas(WIDTH, HEIGHT).getContext('2d');
context.imageSmoothingEnabled = false;
context.drawImage(image, 0, 0, WIDTH, HEIGHT);
const rgba = context.getImageData(0, 0, WIDTH, HEIGHT).data;
const mask = new PixelBuffer(WIDTH, HEIGHT);
regions.forEach(([, outline], index) => {
  if (outline.length) mask.poly(outline, [index, 0, 0]);
});

const layers = regions.map(([name]) => ({ name, strips: [] }));
for (let y = 0; y < HEIGHT; y += 1) {
  for (let x = 0; x < WIDTH;) {
    const index = mask.data[(y * WIDTH + x) * 4];
    let end = x + 1;
    while (end < WIDTH && mask.data[(y * WIDTH + end) * 4] === index) end += 1;

    const strip = Buffer.alloc(6 + (end - x) * 3);
    strip.writeUInt16LE(x, 0);
    strip.writeUInt16LE(y, 2);
    strip.writeUInt16LE(end - x, 4);
    for (let i = x; i < end; i += 1) {
      const input = (y * WIDTH + i) * 4;
      const output = 6 + (i - x) * 3;
      strip[output] = rgba[input];
      strip[output + 1] = rgba[input + 1];
      strip[output + 2] = rgba[input + 2];
    }
    layers[index].strips.push(strip);
    x = end;
  }
}

const art = Object.fromEntries(layers.map(({ name, strips }) => [
  name, deflateRawSync(Buffer.concat(strips), { level: 9 }).toString('base64'),
]));
const output = new URL('./room-art.json', import.meta.url);
await writeFile(output, `${JSON.stringify(art, null, 2)}\n`);
console.log(`Arte preparado: ${layers.length} capas, ${WIDTH}×${HEIGHT} píxeles.`);
