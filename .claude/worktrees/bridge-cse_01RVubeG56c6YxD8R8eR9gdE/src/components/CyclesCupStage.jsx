import React, { useEffect, useRef, useState } from 'react';
import { useInView } from '../utils/useInView';

const TOTAL_FRAMES = 16;
const FRAME_URLS = Array.from(
  { length: TOTAL_FRAMES },
  (_, i) => `/cycles_frames/frame_${String(i).padStart(2, '0')}.webp`
);
const PLATE_URLS = {
  hero: '/cycles_frames/cycles_hero.webp',
  exploded: '/cycles_frames/cycles_exploded.webp',
  peek: '/cycles_frames/cycles_peek.webp',
};

// One shared Image per URL, so every Cycles stage on the page reuses the same downloads.
const imageCache = new Map();
function loadShared(url, onLoad) {
  let entry = imageCache.get(url);
  if (!entry) {
    const img = new Image();
    img.decoding = 'async';
    entry = { img, ready: false, waiters: [] };
    const thisEntry = entry;
    img.onload = () => {
      thisEntry.ready = true;
      thisEntry.waiters.splice(0).forEach((fn) => fn(img));
    };
    img.src = url;
    imageCache.set(url, entry);
  }
  if (entry.ready) {
    onLoad(entry.img);
    return () => {};
  }
  entry.waiters.push(onLoad);
  const waiters = entry.waiters;
  return () => {
    const i = waiters.indexOf(onLoad);
    if (i >= 0) waiters.splice(i, 1);
  };
}

const EXPLODED_CALLOUTS = [
  { top: '10%', side: 'right', num: '06', label: 'Crystal Dome & Kraft Seal' },
  { top: '26%', side: 'left', num: '05', label: 'Roasted Almonds & Mint' },
  { top: '40%', side: 'right', num: '04', label: 'Oreos, Biscuits & 70% Fudge' },
  { top: '55%', side: 'left', num: '03', label: 'Ruby Berries & Compote' },
  { top: '70%', side: 'right', num: '02', label: 'Whipped Mascarpone Swirl' },
  { top: '85%', side: 'left', num: '01', label: 'Sponge Cake & Butter Crumb' },
];

/**
 * Renders genuine Blender 4.5 CYCLES ray-traced frames with smooth scroll scrubbing,
 * interactive 3D pointer tilt, floating golden bokeh particles, and Exploded / Peek modes.
 */
export default function CyclesCupStage({
  progressRef = null,
  staticMode = false,
  exploded = false,
  sealPeeled = false,
  accentColor = '#E02E4A',
  stageCallout = '',
}) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const tiltRef = useRef({ rx: 0, ry: 0, targetRx: 0, targetRy: 0 });
  const imagesRef = useRef({
    frames: new Array(TOTAL_FRAMES).fill(null),
    hero: null,
    exploded: null,
    peek: null,
  });
  const [loadedCount, setLoadedCount] = useState(0);
  const nearViewport = useInView(rootRef, { rootMargin: '600px', once: true });
  const visible = useInView(rootRef, { rootMargin: '50px' });

  // Load the Cycles WebP plates once the stage is close to the screen. The static hero only
  // needs its three plates; the 16 scroll frames are fetched only by the scrubbing stages.
  useEffect(() => {
    if (!nearViewport) return undefined;
    const cancels = [];
    const track = (url, assign) => {
      cancels.push(
        loadShared(url, (img) => {
          assign(img);
          setLoadedCount((c) => c + 1);
        })
      );
    };

    track(PLATE_URLS.hero, (img) => {
      imagesRef.current.hero = img;
    });
    track(PLATE_URLS.exploded, (img) => {
      imagesRef.current.exploded = img;
    });
    track(PLATE_URLS.peek, (img) => {
      imagesRef.current.peek = img;
    });
    if (!staticMode) {
      FRAME_URLS.forEach((url, idx) => {
        track(url, (img) => {
          imagesRef.current.frames[idx] = img;
        });
      });
    }

    return () => cancels.forEach((cancel) => cancel());
  }, [nearViewport, staticMode]);

  // 60fps Canvas Render Loop for silky sub-frame scrubbing & tilt (paused while off screen)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !visible) return;
    const ctx = canvas.getContext('2d');
    let rafId;

    const W = 760;
    const H = 920;
    canvas.width = W;
    canvas.height = H;

    const drawCentered = (img, alpha = 1) => {
      if (!img || !img.complete || img.naturalWidth === 0) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const scale = Math.min(W / img.naturalWidth, H / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (W - dw) * 0.5;
      const dy = (H - dh) * 0.5;
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    };

    const renderLoop = () => {
      ctx.clearRect(0, 0, W, H);

      const store = imagesRef.current;

      if (exploded && store.exploded) {
        drawCentered(store.exploded, 1);
      } else if (sealPeeled && store.peek) {
        drawCentered(store.peek, 1);
      } else if (staticMode) {
        const heroImg = store.hero || store.frames[TOTAL_FRAMES - 1] || store.frames[0];
        drawCentered(heroImg, 1);
      } else {
        const rawP = progressRef ? Math.max(0, Math.min(1, progressRef.current)) : 1;
        const exact = rawP * (TOTAL_FRAMES - 1);
        const idxA = Math.floor(exact);
        const idxB = Math.min(TOTAL_FRAMES - 1, idxA + 1);
        const frac = exact - idxA;

        // Pick nearest loaded fallback if still streaming
        let imgA = store.frames[idxA];
        if (!imgA) {
          for (let k = idxA; k >= 0; k--) {
            if (store.frames[k]) {
              imgA = store.frames[k];
              break;
            }
          }
          if (!imgA) imgA = store.hero;
        }
        const imgB = store.frames[idxB] || imgA;

        if (imgA && imgB && idxA !== idxB && frac > 0.01) {
          // Boosted cross-dissolve so mid-frame transition never dips in opacity
          drawCentered(imgA, Math.min(1, 1.35 * (1 - frac)));
          drawCentered(imgB, Math.min(1, 1.35 * frac));
        } else if (imgA) {
          drawCentered(imgA, 1);
        }
      }

      // Smooth 3D perspective mouse tilt
      const t = tiltRef.current;
      t.rx += (t.targetRx - t.rx) * 0.1;
      t.ry += (t.targetRy - t.ry) * 0.1;
      canvas.style.transform = `perspective(1100px) rotateX(${t.rx.toFixed(2)}deg) rotateY(${t.ry.toFixed(2)}deg)`;

      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [exploded, sealPeeled, staticMode, progressRef, loadedCount, visible]);

  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    tiltRef.current.targetRy = nx * 7.5;
    tiltRef.current.targetRx = -ny * 5.5;
  };

  const handlePointerLeave = () => {
    tiltRef.current.targetRx = 0;
    tiltRef.current.targetRy = 0;
  };

  return (
    <div
      ref={rootRef}
      className="tss-cycles-stage"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Dynamic Stage Studio Backlight Halo */}
      <div
        className="tss-cycles-halo"
        style={{
          background: `radial-gradient(circle, ${accentColor}44 0%, rgba(245, 166, 35, 0.14) 44%, rgba(18, 11, 9, 0) 72%)`,
        }}
      />

      {/* Studio Floor Contact Shadow */}
      <div className="tss-cycles-floor-shadow" />

      {/* Crisp Blender 4.5 Cycles Ray-Traced Canvas */}
      <canvas
        ref={canvasRef}
        className="tss-cycles-canvas"
        aria-label="Blender Cycles ray-traced 3D Sweet Spot dessert cup"
      />

      {/* Floating Annotated Callout Pins when Exploded X-Ray is Active */}
      {exploded && (
        <div className="tss-exploded-annotations" aria-hidden="true">
          {EXPLODED_CALLOUTS.map((pin) => (
            <div
              key={pin.num}
              className={`tss-exploded-pin is-${pin.side}`}
              style={{ top: pin.top }}
            >
              <span className="tss-pin-num">{pin.num}</span>
              <span className="tss-pin-text">{pin.label}</span>
            </div>
          ))}
        </div>
      )}

      {/* Subtle Bottom Craft Pill */}
      {!exploded && stageCallout && (
        <div className="tss-cycles-caption-pill">
          <span className="tss-cycles-badge-dot" style={{ background: accentColor }} />
          <span>{stageCallout}</span>
        </div>
      )}
    </div>
  );
}
