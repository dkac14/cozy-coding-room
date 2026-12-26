import { createCanvas, loadImage } from '@napi-rs/canvas';
import { PixelBuffer, WIDTH, HEIGHT } from './canvas.js';
import { getTheme } from './themes.js';
import { room, effects, screen } from './layers/dusk.js';
import { pose, hands } from './layers/poses.js';
export { PixelBuffer, WIDTH as FRAME_WIDTH, HEIGHT as FRAME_HEIGHT };

async function readArt(name) {
  const img = await loadImage(new URL('../../assets/' + name + '.png', import.meta.url));
  if (img.width * 2 !== img.height * 3) throw new Error('Se requiere arte 3:2');
  const ctx = createCanvas(WIDTH, HEIGHT).getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, WIDTH, HEIGHT);
  return new PixelBuffer(WIDTH, HEIGHT, ctx.getImageData(0,0,WIDTH,HEIGHT).data);
}
const art = await Promise.all(['focus','half','back'].map(readArt));

export class SceneRenderer {
  constructor(theme, {frameCount=60}={}) {
    this.theme = typeof theme === 'number' ? getTheme(theme) : theme;
    this.frameCount = frameCount;
    this.base = room(art[0], this.theme.id);
  }
  renderFrame(frame) {
    const n = this.frameCount;
    const t = Math.floor(60 * (((frame % n)+n)%n) / n);
    const pb = this.base.clone();
    pose(pb, art, t, this.theme);
    hands(pb, art[0], t, this.theme);
    screen(pb,t,this.theme);
    effects(pb,t,this.theme.id);
    return pb;
  }
  renderAll() {
    return Array.from({length:this.frameCount},(_,i)=>this.renderFrame(i).data);
  }
}
export function renderFrame(state,frame,frameCount=60) {
  return new SceneRenderer(state,{frameCount}).renderFrame(frame);
}
