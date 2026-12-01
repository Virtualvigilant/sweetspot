import manifest from '../data/imageManifest.json';

// How wide each kind of image is drawn, so the browser downloads the smallest copy that stays sharp.
export const IMG_SIZES = {
  thumb: '64px',
  world: '(max-width: 768px) 75vw, (max-width: 1100px) 46vw, 300px',
  product: '(max-width: 768px) 92vw, (max-width: 1100px) 46vw, 410px',
  half: '(max-width: 1100px) 92vw, 620px',
  lookbook: '(max-width: 1100px) 46vw, 410px',
  lightbox: '(max-width: 960px) 92vw, 880px',
};

/**
 * Props for an <img> that serves the optimized WebP copies made by `npm run optimize:images`.
 * Keeps the original `/images/...jpg` path as the key, so product data stays unchanged.
 * Paths without optimized copies are returned as-is.
 */
export function responsiveImg(src, sizes = IMG_SIZES.product) {
  const entry = manifest[src];
  if (!entry) return { src };
  const { base, widths } = entry;
  const fallback = widths.find((w) => w >= 960) ?? widths[widths.length - 1];
  return {
    src: `${base}-${fallback}.webp`,
    srcSet: widths.map((w) => `${base}-${w}.webp ${w}w`).join(', '),
    sizes,
    decoding: 'async',
  };
}
