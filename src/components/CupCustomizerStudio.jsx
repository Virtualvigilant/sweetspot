import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import confetti from 'canvas-confetti';
import {
  Sparkles,
  Layers,
  Eye,
  RotateCcw,
  ShoppingBag,
  Check,
  Hand,
  ChevronRight,
} from 'lucide-react';
import { CUSTOMIZER_OPTIONS } from '../data/sweetSpotData';
import { CupStudioLighting, SweetSpotCupModel } from './SweetSpotCup3D';
import CyclesCupStage from './CyclesCupStage';

class WebGLErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const STEP_TABS = [
  { key: 'base', short: '1. Base' },
  { key: 'cream', short: '2. Cream' },
  { key: 'fruits', short: '3. Fruits' },
  { key: 'cookies', short: '4. Crunch' },
  { key: 'nuts', short: '5. Nuts' },
];

export default function CupCustomizerStudio({ onAddCustomCup }) {
  const [selected, setSelected] = useState({
    base: CUSTOMIZER_OPTIONS.base.items[0],
    cream: CUSTOMIZER_OPTIONS.cream.items[0],
    fruits: CUSTOMIZER_OPTIONS.fruits.items[0],
    cookies: CUSTOMIZER_OPTIONS.cookies.items[0],
    nuts: CUSTOMIZER_OPTIONS.nuts.items[0],
  });

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [mobileStep, setMobileStep] = useState('base');
  const [touchSpin, setTouchSpin] = useState(false);

  const [viewMode, setViewMode] = useState('3d'); // '3d' | 'cycles'
  const [exploded, setExploded] = useState(false);
  const [sealPeeled, setSealPeeled] = useState(true);
  const [customTitle, setCustomTitle] = useState('');
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const totalPrice = useMemo(() => {
    return (
      selected.base.price +
      selected.cream.price +
      selected.fruits.price +
      selected.cookies.price +
      selected.nuts.price
    );
  }, [selected]);

  const generatedName = useMemo(() => {
    if (customTitle.trim()) return customTitle.trim();
    const fWord = selected.fruits.name.split(' ')[0];
    const bWord = selected.base.name.split(' ')[0];
    return `The ${fWord} ${bWord} Bespoke Cup`;
  }, [customTitle, selected]);

  const handleRandomize = () => {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    setSelected({
      base: pick(CUSTOMIZER_OPTIONS.base.items),
      cream: pick(CUSTOMIZER_OPTIONS.cream.items),
      fruits: pick(CUSTOMIZER_OPTIONS.fruits.items),
      cookies: pick(CUSTOMIZER_OPTIONS.cookies.items),
      nuts: pick(CUSTOMIZER_OPTIONS.nuts.items),
    });
  };

  const handleAddBespoke = () => {
    confetti({
      particleCount: 65,
      spread: 68,
      origin: { y: 0.72 },
      colors: ['#E02E4A', '#F5A623', '#FFF3DF', '#78B856'],
    });

    onAddCustomCup({
      id: `custom-${Date.now()}`,
      name: generatedName,
      price: totalPrice,
      image: '/images/brand/four-signature-lineup.jpg',
      isCustom: true,
      layers: [
        selected.base.name,
        selected.cream.name,
        selected.fruits.name,
        selected.cookies.name,
        selected.nuts.name,
      ],
    });

    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2200);
  };

  const cyclesFallback = (
    <CyclesCupStage
      staticMode={true}
      exploded={exploded}
      sealPeeled={sealPeeled}
      accentColor={selected.fruits.fruitColor}
      stageCallout={generatedName}
    />
  );

  const visibleEntries = isMobile
    ? Object.entries(CUSTOMIZER_OPTIONS).filter(([k]) => k === mobileStep)
    : Object.entries(CUSTOMIZER_OPTIONS);

  const currentStepIdx = STEP_TABS.findIndex((s) => s.key === mobileStep);

  return (
    <section id="customizer" className="tss-customizer-section">
      <div className="tss-container">
        <div className="tss-section-header">
          <span className="tss-kicker">INTERACTIVE 3D CUP STUDIO</span>
          <h2 className="tss-section-title">
            Architect Your Own <em>Dream Sweet Spot Cup</em>
          </h2>
          <p className="tss-section-sub">
            Mix sponge cakes, whipped mousses, fresh orchard fruits, cookies, and roasted nuts in
            real-time 3D—or switch to Cycles Studio View to inspect the ray-traced finish.
          </p>
        </div>

        <div className="tss-studio-grid">
          {/* Preview Stage (Compact on Mobile so Cup + Active Step Picker stay visible together!) */}
          <div className="tss-studio-stage-card">
            <div className="tss-studio-stage-topbar">
              <div>
                <span className="tss-studio-live-pill">
                  {viewMode === '3d' ? 'LIVE 360° 3D CUSTOMIZER' : 'BLENDER CYCLES STUDIO VIEW'}
                </span>
                <h4>{generatedName}</h4>
              </div>
              <div className="tss-studio-price-tag">KES {totalPrice}</div>
            </div>

            <div className="tss-studio-canvas-box">
              {viewMode === 'cycles' ? (
                cyclesFallback
              ) : (
                <WebGLErrorBoundary fallback={cyclesFallback}>
                  <Canvas
                    dpr={[1, 2]}
                    camera={{ position: [0, 0.42, 5.75], fov: 37 }}
                    gl={{ antialias: true, alpha: true }}
                    style={{ touchAction: !isMobile || touchSpin ? 'none' : 'pan-y' }}
                  >
                    <Suspense fallback={null}>
                      <CupStudioLighting />
                      <SweetSpotCupModel
                        exploded={exploded}
                        sealPeeled={sealPeeled}
                        customConfig={selected}
                        autoSpin={true}
                      />
                      {(!isMobile || touchSpin) && (
                        <OrbitControls
                          enableZoom={false}
                          enablePan={false}
                          minPolarAngle={Math.PI / 4}
                          maxPolarAngle={Math.PI / 1.8}
                        />
                      )}
                    </Suspense>
                  </Canvas>
                </WebGLErrorBoundary>
              )}
            </div>

            <div className="tss-studio-toolbar">
              <button
                className={`tss-studio-tool-btn ${viewMode === 'cycles' ? 'is-active' : ''}`}
                onClick={() => setViewMode((m) => (m === '3d' ? 'cycles' : '3d'))}
              >
                <Sparkles size={14} />
                <span>{viewMode === '3d' ? 'Cycles View' : 'Live 3D'}</span>
              </button>
              <button
                className={`tss-studio-tool-btn ${sealPeeled ? 'is-active' : ''}`}
                onClick={() => {
                  setExploded(false);
                  setSealPeeled((v) => !v);
                }}
              >
                <Eye size={14} />
                <span>{sealPeeled ? 'Close Lid' : 'Open Lid'}</span>
              </button>
              <button
                className={`tss-studio-tool-btn ${exploded ? 'is-active' : ''}`}
                onClick={() => {
                  setSealPeeled(false);
                  setExploded((v) => !v);
                }}
              >
                <Layers size={14} />
                <span>{exploded ? 'Merge' : 'Explode'}</span>
              </button>
              <button className="tss-studio-tool-btn" onClick={handleRandomize}>
                <RotateCcw size={14} />
                <span>Surprise</span>
              </button>
              {isMobile && viewMode === '3d' && (
                <button
                  className={`tss-studio-tool-btn ${touchSpin ? 'is-active' : ''}`}
                  onClick={() => setTouchSpin((v) => !v)}
                >
                  <Hand size={14} />
                  <span>{touchSpin ? 'Lock Scroll' : 'Touch Spin'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Right 5-Layer Ingredient Picker (Single-Screen Stepper Tabs on Mobile!) */}
          <div className="tss-studio-controls-panel">
            {isMobile && (
              <div className="tss-mobile-step-tabs" role="tablist">
                {STEP_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    className={`tss-mob-step-btn ${mobileStep === tab.key ? 'is-active' : ''}`}
                    onClick={() => setMobileStep(tab.key)}
                  >
                    {tab.short}
                  </button>
                ))}
              </div>
            )}

            {visibleEntries.map(([groupKey, groupData]) => (
              <div key={groupKey} className="tss-option-group">
                <div className="tss-option-group-head">
                  <h4>{groupData.title}</h4>
                  {isMobile && currentStepIdx < STEP_TABS.length - 1 && (
                    <button
                      className="tss-next-step-link"
                      onClick={() => setMobileStep(STEP_TABS[currentStepIdx + 1].key)}
                    >
                      Next Layer <ChevronRight size={14} />
                    </button>
                  )}
                </div>
                <div className="tss-option-chips">
                  {groupData.items.map((item) => {
                    const active = selected[groupKey]?.id === item.id;
                    const swatchColor =
                      item.color || item.fruitColor || item.fudgeColor || item.nutColor;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setSelected((prev) => ({ ...prev, [groupKey]: item }));
                          setViewMode('3d');
                        }}
                        className={`tss-option-chip ${active ? 'is-selected' : ''}`}
                      >
                        <span
                          className="tss-color-swatch"
                          style={{ backgroundColor: swatchColor }}
                        />
                        <span className="tss-chip-name">{item.name}</span>
                        <span className="tss-chip-price">
                          {item.price > 0 ? `+${item.price}` : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div className="tss-custom-name-box">
              <label htmlFor="custom-cup-name">Name Your Creation (Printed on Your Kraft Seal!)</label>
              <input
                id="custom-cup-name"
                type="text"
                maxLength={36}
                placeholder="e.g. Blessing's Golden Berry Cloud..."
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
              />
            </div>

            <div className="tss-studio-checkout-bar">
              <div>
                <span className="tss-checkout-sub">BESPOKE 5-LAYER CUP</span>
                <strong className="tss-checkout-total">KES {totalPrice}</strong>
              </div>
              <button className="tss-btn-primary tss-studio-submit" onClick={handleAddBespoke}>
                {justAdded ? (
                  <>
                    <Check size={18} />
                    <span>Added to Bag!</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag size={18} />
                    <span>Seal & Add Cup</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
