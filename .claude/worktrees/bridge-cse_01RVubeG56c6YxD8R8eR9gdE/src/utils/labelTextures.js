import * as THREE from 'three';

/**
 * Generates the authentic circular "THE SWEET SPOT • HANDCRAFTED IN NAKURU" medallion texture
 * matching the physical sticker badge in the brand photographs.
 */
export function createFrontBadgeTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm cream matte sticker paper base
  ctx.fillStyle = '#F5EFE4';
  ctx.fillRect(0, 0, size, size);

  // Subtle paper fiber speckle
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.04;
    ctx.fillStyle = `rgba(90, 62, 40, ${alpha})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const cx = size / 2;
  const cy = size / 2;

  // Outer soft rim & inner espresso ink border ring
  ctx.strokeStyle = '#241914';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, 438, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(36, 25, 20, 0.25)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 420, 0, Math.PI * 2);
  ctx.stroke();

  // Center Typography: THE / SWEET / SPOT
  ctx.fillStyle = '#241914';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '500 54px "Plus Jakarta Sans", sans-serif';
  ctx.letterSpacing = '10px';
  ctx.fillText('THE', cx + 4, cy - 135);

  ctx.font = '600 124px "Plus Jakarta Sans", sans-serif';
  ctx.letterSpacing = '6px';
  ctx.fillText('SWEET', cx + 3, cy - 22);
  ctx.fillText('SPOT', cx + 3, cy + 98);

  // Little botanical two-leaf sprout icon under SPOT
  ctx.save();
  ctx.translate(cx, cy + 205);
  ctx.strokeStyle = '#241914';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Left leaf
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.quadraticCurveTo(-34, 8, -32, -22);
  ctx.quadraticCurveTo(-4, -20, 0, 18);
  ctx.stroke();

  // Right leaf
  ctx.beginPath();
  ctx.moveTo(0, 18);
  ctx.quadraticCurveTo(34, 8, 32, -22);
  ctx.quadraticCurveTo(4, -20, 0, 18);
  ctx.stroke();
  ctx.restore();

  // Curved bottom arc text: HANDCRAFTED IN NAKURU
  const arcText = 'HANDCRAFTED IN NAKURU';
  const radius = 352;
  const totalAngle = 1.92; // radians span along bottom arc
  const startAngle = Math.PI / 2 + totalAngle / 2;

  ctx.save();
  ctx.font = '600 38px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#2A1D17';
  for (let i = 0; i < arcText.length; i++) {
    const ch = arcText[i];
    const frac = i / (arcText.length - 1);
    const angle = startAngle - frac * totalAngle;
    ctx.save();
    ctx.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
    ctx.rotate(angle - Math.PI / 2);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Generates the authentic fibrous Kraft paper tamper seal strip texture:
 * "SEALED FRESH • PEEL TO INDULGE"
 */
export function createSealStripTexture() {
  const w = 256;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Natural Kraft paper tone
  ctx.fillStyle = '#C9A477';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical kraft fibers
  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const len = 6 + Math.random() * 24;
    ctx.strokeStyle =
      Math.random() > 0.5 ? 'rgba(88, 56, 28, 0.08)' : 'rgba(255, 238, 210, 0.07)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }

  // Subtle edge shadow lines
  ctx.fillStyle = 'rgba(72, 44, 20, 0.14)';
  ctx.fillRect(0, 0, 8, h);
  ctx.fillRect(w - 8, 0, 8, h);

  // Vertical stamped typography along front & back runs
  ctx.save();
  ctx.translate(w / 2, h * 0.24);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#2B1D14';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SEALED FRESH  •  PEEL TO INDULGE', 0, 0);
  ctx.restore();

  ctx.save();
  ctx.translate(w / 2, h * 0.76);
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#2B1D14';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 42px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SEALED FRESH  •  PEEL TO INDULGE', 0, 0);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16;
  texture.needsUpdate = true;
  return texture;
}
