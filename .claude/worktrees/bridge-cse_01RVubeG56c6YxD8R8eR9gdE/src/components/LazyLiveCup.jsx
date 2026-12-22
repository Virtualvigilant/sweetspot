import React, { Suspense, lazy, useRef } from 'react';
import { useInView } from '../utils/useInView';

const loadLiveCup = () => import('./LiveCupCanvas');
const LiveCupCanvas = lazy(loadLiveCup);

/** Starts downloading three.js and the cup model in the background, without rendering anything. */
export function prefetchLiveCup() {
  return loadLiveCup().catch(() => {});
}

/**
 * Live 3D cup that only loads once it is near the screen, and stops rendering
 * while scrolled out of view so it does not slow the rest of the page down.
 */
export default function LazyLiveCup(props) {
  const holderRef = useRef(null);
  const nearViewport = useInView(holderRef, { rootMargin: '400px', once: true });
  const visible = useInView(holderRef, { rootMargin: '100px' });

  return (
    <div ref={holderRef} style={{ width: '100%', height: '100%' }}>
      {nearViewport && (
        <Suspense fallback={<div className="tss-3d-loading">Loading 3D…</div>}>
          <LiveCupCanvas {...props} frameloop={visible ? 'always' : 'never'} />
        </Suspense>
      )}
    </div>
  );
}
