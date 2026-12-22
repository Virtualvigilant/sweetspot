import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { CupStudioLighting, SweetSpotCupModel } from './SweetSpotCup3D';

// Everything that needs three.js lives behind this file, so it is split into its own
// chunk and only downloaded when a live 3D view is about to be shown (see LazyLiveCup).
export default function LiveCupCanvas({
  mode = 'customizer',
  scrollProgressRef = null,
  exploded = false,
  sealPeeled = false,
  customConfig = null,
  autoSpin = true,
  allowDrag = true,
  maxPolarAngle = Math.PI / 1.75,
  frameloop = 'always',
}) {
  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.42, 5.75], fov: 37 }}
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: allowDrag ? 'none' : 'pan-y' }}
      frameloop={frameloop}
    >
      <Suspense fallback={null}>
        <CupStudioLighting />
        <SweetSpotCupModel
          mode={mode}
          scrollProgressRef={scrollProgressRef}
          exploded={exploded}
          sealPeeled={sealPeeled}
          customConfig={customConfig}
          autoSpin={autoSpin}
        />
        {allowDrag && (
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={maxPolarAngle}
          />
        )}
      </Suspense>
    </Canvas>
  );
}
