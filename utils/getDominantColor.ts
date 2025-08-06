import { FastAverageColor } from 'fast-average-color';

export async function getGradientFromImage(imageUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'Anonymous';
    img.src = imageUrl;

    img.onload = () => {
      const fac = new FastAverageColor();
      const color = fac.getColor(img);
      const [r, g, b] = color.value;
      const gradient = `linear-gradient(to right, rgba(${r},${g},${b},0.9), rgba(${r},${g},${b},0.6))`;
      resolve(gradient);
    };
  });
}
