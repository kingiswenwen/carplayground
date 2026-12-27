import {paintColor, type PaintColor} from './showroom-paint';

export const swatches = [
  ['红色','#ee403f'], ['橙色','#fa8423'], ['黄色','#ffd22e'], ['绿色','#39af63'],
  ['蓝色','#2489ed'], ['紫色','#a86cde'], ['白色','#ffffff'], ['银灰色','#a5b0b9'], ['黑色','#202531'],
] as const;

// Use the child's saved paint when available, including on a return to the gallery.
export function colorFamily(paint: PaintColor | string) {
  const {hue, saturation, brightness} = typeof paint === 'string' ? paintColor(paint) : paint;
  if (brightness < 24) return '黑色';
  if (saturation < 18) return brightness >= 86 ? '白色' : '银灰色';
  if (hue < 15 || hue >= 330) return '红色';
  if (hue < 39) return '橙色';
  if (hue < 68) return '黄色';
  if (hue < 170) return '绿色';
  if (hue < 253) return '蓝色';
  return '紫色';
}
