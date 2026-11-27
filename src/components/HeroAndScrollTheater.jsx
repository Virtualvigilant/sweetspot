import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import {
  Layers,
  ArrowDown,
  Sparkles,
  Eye,
  CheckCircle2,
  ShieldCheck,
  Rotate3d,
  Maximize2,
  Hand,
} from 'lucide-react';
import CyclesCupStage from './CyclesCupStage';
import { CupStudioLighting, SweetSpotCupModel } from './SweetSpotCup3D';
import { SCROLL_STAGES } from '../data/sweetSpotData';

export default function HeroAndScrollTheater({
  theme = 'dark',
  onExploreMenu,
  onJumpCustomizer,
}) {
  const theaterRef = useRef(null);
  const scrollProgressRef = useRef(0);

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 768 : false
  );
  const [touchSpinEnabled, setTouchSpinEnabled] = useState(false);

  const [heroEngine, setHeroEngine] = useState('cycles'); // 'cycles' | '3d'
  const [heroPeeled, setHeroPeeled] = useState(false);
  const [heroExploded, setHeroExploded] = useState(false);

  const [mainEngine, setMainEngine] = useState('cycles'); // 'cycles' | '3d'
  const [activeStage, setActiveStage] = useState(0);
  const [exploded, setExploded] = useState(false);
  const [sealPeeled, setSealPeeled] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onMqChange = (e) => setIsMobile(e.matches);
    setIsMobile(mq.matches);
    mq.addEventListener('change', onMqChange);
    return () => mq.removeEventListener('change', onMqChange);
  }, []);

  useEffect(() => {
    let rafId = null;

    const updateScroll = () => {
      rafId = null;
      if (!theaterRef.current) return;

      const rect = theaterRef.current.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const scrollable = Math.max(1, rect.height - vh);
      const rawP = Math.max(0, Math.min(1, -rect.top / scrollable));
      scrollProgressRef.current = rawP;

      const pctRounded = Math.round(rawP * 100);
      setProgressPct((prev) => (Math.abs(prev - pctRounded) >= 1 ? pctRounded : prev));

      let foundIdx = 0;
      for (let i = 0; i < SCROLL_STAGES.length; i++) {
        const [start, end] = SCROLL_STAGES[i].progressRange;
        if (rawP >= start && rawP <= end + 0.001) {
          foundIdx = i;
          break;
        }
      }
      setActiveStage((prev) => (prev !== foundIdx ? foundIdx : prev));
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateScroll);
      }
    };

    updateScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const scrubToStage = (idx) => {
    if (!theaterRef.current) return;
    setExploded(false);
    setSealPeeled(false);
    const [start, end] = SCROLL_STAGES[idx].progressRange;
    const targetProgress = idx === SCROLL_STAGES.length - 1 ? 0.98 : (start + end) * 0.55;
    const theaterTop = theaterRef.current.getBoundingClientRect().top + window.scrollY;
    const scrollable = Math.max(1, theaterRef.current.offsetHeight - window.innerHeight);
    window.scrollTo({
      top: theaterTop + scrollable * targetProgress,
      behavior: 'smooth',
    });
  };

  const rawStageData = SCROLL_STAGES[activeStage] || SCROLL_STAGES[0];
  const resolveAccent = (st) =>
    theme === 'light' && st.id === 'stage-02' ? '#B87A35' : st.accent;
  const currentStageData = {
    ...rawStageData,
    accent: resolveAccent(rawStageData),
  };
  const allowOrbitDrag = !isMobile || touchSpinEnabled;

  const renderLive3DCanvas = (isScrollMode, exp, peel, spin = false, interactive = true) => (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.42, 5.75], fov: 37 }}
      gl={{ antialias: true, alpha: true }}
      style={{ touchAction: allowOrbitDrag && interactive ? 'none' : 'pan-y' }}
    >
      <Suspense fallback={null}>
        <CupStudioLighting />
        <SweetSpotCupModel
          mode={isScrollMode ? 'scroll' : 'customizer'}
          scrollProgressRef={isScrollMode ? scrollProgressRef : null}
          exploded={exp}
          sealPeeled={peel}
          autoSpin={spin || (isMobile && !touchSpinEnabled)}
        />
        {interactive && allowOrbitDrag && (
          <OrbitControls
            enableZoom={false}
            enablePan={false}
            minPolarAngle={Math.PI / 4}
            maxPolarAngle={Math.PI / 1.75}
          />
        )}
      </Suspense>
    </Canvas>
  );

  return (
    <div className="tss-hero-theater-master">
      {/* SECTION 1: HERO WITH CYCLES STUDIO + LIVE 360° 3D SWITCHER */}
      <section className="tss-hero-section">
        <div className="tss-container tss-hero-grid">
          <div className="tss-hero-copy">
            <div className="tss-eyebrow-pill">
              <span className="tss-live-dot" />
              <span>HANDCRAFTED IN NAKURU • SEALED FRESH</span>
            </div>

            <h1 className="tss-hero-title">
              Sealed Fresh.
              <br />
              <em>Peel to Indulge.</em>
            </h1>

            <p className="tss-hero-lead">
              Artisanal layered sponge cake cups, velvet mascarpone parfaits, Rift Valley berries,
              sun-ripened mixed fruits, and thick gourmet fruit cocktails—crafted layer by layer and
              delivered chilled across Nakuru.
            </p>

            <div className="tss-hero-cta-row">
              <button
                className="tss-btn-primary"
                onClick={() => {
                  const el = document.getElementById('anatomy');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <span>Scroll 3D Layers</span>
                <ArrowDown size={17} />
              </button>

              <button className="tss-btn-secondary" onClick={onJumpCustomizer}>
                <Sparkles size={16} />
                <span>3D Cup Studio</span>
              </button>
            </div>

            <div className="tss-hero-sub-toggles">
              <button
                className={`tss-btn-ghost ${heroPeeled ? 'is-active' : ''}`}
                onClick={() => {
                  setHeroExploded(false);
                  setHeroPeeled((v) => !v);
                }}
              >
                <ShieldCheck size={15} />
                <span>{heroPeeled ? 'Re-Seal Lid' : 'Peel Freshness Seal'}</span>
              </button>

              <button
                className={`tss-btn-ghost ${heroExploded ? 'is-active' : ''}`}
                onClick={() => {
                  setHeroPeeled(false);
                  setHeroExploded((v) => !v);
                }}
              >
                <Layers size={15} />
                <span>{heroExploded ? 'Assemble Cup' : 'Exploded X-Ray'}</span>
              </button>
            </div>

            <div className="tss-hero-trust-row">
              <div className="tss-trust-stat">
                <strong>6 Artisan Layers</strong>
                <span>Cake • Cream • Fruit</span>
              </div>
              <div className="tss-trust-divider" />
              <div className="tss-trust-stat">
                <strong>100% Farm Fresh</strong>
                <span>Morning Harvest</span>
              </div>
              <div className="tss-trust-divider" />
              <div className="tss-trust-stat">
                <strong>M-Pesa Express</strong>
                <span>Fast Nakuru Drop</span>
              </div>
            </div>
          </div>

          {/* Right Column (Moves nicely into view on mobile too!): Dual-Engine Showcase */}
          <div className="tss-hero-visual-col">
            <div className="tss-engine-switcher" role="tablist" aria-label="Render mode">
              <button
                className={heroEngine === 'cycles' ? 'is-active' : ''}
                onClick={() => setHeroEngine('cycles')}
              >
                <Sparkles size={13} /> Cycles View
              </button>
              <button
                className={heroEngine === '3d' ? 'is-active' : ''}
                onClick={() => setHeroEngine('3d')}
              >
                <Rotate3d size={14} /> Live 3D
              </button>
              {isMobile && heroEngine === '3d' && (
                <button
                  className={touchSpinEnabled ? 'is-active' : ''}
                  onClick={() => setTouchSpinEnabled((v) => !v)}
                >
                  <Hand size={13} /> {touchSpinEnabled ? 'Lock Scroll' : 'Touch Spin'}
                </button>
              )}
            </div>

            {heroEngine === 'cycles' ? (
              <CyclesCupStage
                staticMode={true}
                exploded={heroExploded}
                sealPeeled={heroPeeled}
                accentColor="#E02E4A"
                stageCallout={
                  isMobile
                    ? 'Blender Cycles Ray-Traced Studio'
                    : 'Blender Cycles Ray-Traced • Move Cursor to Tilt'
                }
              />
            ) : (
              <div className="tss-live3d-stage-wrap">
                <div
                  className="tss-cycles-halo"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(224,46,74,0.32) 0%, rgba(245,166,35,0.14) 44%, rgba(18,11,9,0) 72%)',
                  }}
                />
                <div className="tss-live3d-canvas-holder">
                  {renderLive3DCanvas(false, heroExploded, heroPeeled, true, true)}
                </div>
                <div className="tss-cycles-caption-pill">
                  <Rotate3d size={14} color="#f5a623" />
                  <span>
                    {isMobile && !touchSpinEnabled
                      ? 'Auto-Spinning 3D • Tap "Touch Spin" to Drag'
                      : 'Interactive Live 3D • Drag to Rotate 360°'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* SECTION 2: PINNED 6-STAGE PROGRESSIVE SCROLL */}
      <section id="anatomy" ref={theaterRef} className="tss-scroll-theater">
        <div className="tss-theater-sticky">
          {/* Mobile Compact Top Stage Scrubber Bar (visible <= 1100px where right rail hides!) */}
          <div className="tss-mobile-stage-strip">
            <div className="tss-mobile-stage-pills">
              {SCROLL_STAGES.map((st, idx) => {
                const isCurrent = idx === activeStage;
                const stAccent = resolveAccent(st);
                return (
                  <button
                    key={st.id}
                    onClick={() => scrubToStage(idx)}
                    className={`tss-mob-stage-pill ${isCurrent ? 'is-current' : ''}`}
                    style={
                      isCurrent
                        ? {
                            borderColor: stAccent,
                            background: `${stAccent}24`,
                            color: 'var(--cream-100)',
                          }
                        : undefined
                    }
                  >
                    <span>{st.number}</span> {st.shortLabel}
                  </button>
                );
              })}
            </div>
            <div className="tss-mobile-progress-line">
              <div
                style={{
                  width: `${progressPct}%`,
                  background: currentStageData.accent,
                }}
              />
            </div>
          </div>

          <div className="tss-container tss-theater-layout">
            {/* Column 1: Editorial Stage Story Card */}
            <div className="tss-stage-card" key={currentStageData.id}>
              <div className="tss-stage-card-head">
                <div>
                  <div className="tss-stage-eyebrow" style={{ color: currentStageData.accent }}>
                    {currentStageData.eyebrow}
                  </div>
                  <h2 className="tss-stage-heading">{currentStageData.title}</h2>
                </div>
                <div className="tss-stage-counter-row">
                  <span className="tss-stage-big-num">{currentStageData.number}</span>
                  <span className="tss-stage-total">/06</span>
                </div>
              </div>

              <p className="tss-stage-desc">{currentStageData.description}</p>

              <div className="tss-stage-notes">
                {currentStageData.notes.map((note) => (
                  <span key={note} className="tss-stage-chip">
                    <CheckCircle2 size={12} style={{ color: currentStageData.accent }} />
                    {note}
                  </span>
                ))}
              </div>

              <div className="tss-theater-controls">
                <button
                  className={`tss-xray-btn ${exploded ? 'is-active' : ''}`}
                  onClick={() => {
                    setSealPeeled(false);
                    setExploded((v) => !v);
                  }}
                >
                  <Layers size={14} />
                  <span>{exploded ? 'Collapse' : 'Exploded X-Ray'}</span>
                </button>

                <button
                  className={`tss-xray-btn ${sealPeeled ? 'is-active' : ''}`}
                  onClick={() => {
                    setExploded(false);
                    setSealPeeled((v) => !v);
                  }}
                >
                  <Eye size={14} />
                  <span>{sealPeeled ? 'Close Lid' : 'Peek Under Lid'}</span>
                </button>
              </div>
            </div>

            {/* Column 2 (CENTER): Dual-Engine Stage (Main View + Docked Twin!) */}
            <div className="tss-theater-center-stage">
              <div className="tss-engine-switcher">
                <button
                  className={mainEngine === 'cycles' ? 'is-active' : ''}
                  onClick={() => setMainEngine('cycles')}
                >
                  <Sparkles size={13} /> Cycles View
                </button>
                <button
                  className={mainEngine === '3d' ? 'is-active' : ''}
                  onClick={() => setMainEngine('3d')}
                >
                  <Rotate3d size={14} /> Live 3D
                </button>
                {isMobile && mainEngine === '3d' && (
                  <button
                    className={touchSpinEnabled ? 'is-active' : ''}
                    onClick={() => setTouchSpinEnabled((v) => !v)}
                  >
                    <Hand size={13} /> {touchSpinEnabled ? 'Scroll' : 'Spin'}
                  </button>
                )}
              </div>

              <div className="tss-dual-stage-shell">
                {mainEngine === 'cycles' ? (
                  <CyclesCupStage
                    progressRef={scrollProgressRef}
                    staticMode={false}
                    exploded={exploded}
                    sealPeeled={sealPeeled}
                    accentColor={currentStageData.accent}
                    stageCallout={currentStageData.callout}
                  />
                ) : (
                  <div className="tss-live3d-stage-wrap">
                    <div
                      className="tss-cycles-halo"
                      style={{
                        background: `radial-gradient(circle, ${currentStageData.accent}44 0%, rgba(245,166,35,0.14) 44%, rgba(18,11,9,0) 72%)`,
                      }}
                    />
                    <div className="tss-live3d-canvas-holder">
                      {renderLive3DCanvas(true, exploded, sealPeeled, false, true)}
                    </div>
                    <div className="tss-cycles-caption-pill">
                      <Rotate3d size={14} style={{ color: currentStageData.accent }} />
                      <span>{currentStageData.callout}</span>
                    </div>
                  </div>
                )}

                {/* Companion Docked Twin Preview */}
                <div
                  className="tss-pip-twin-card"
                  onClick={() => setMainEngine((m) => (m === 'cycles' ? '3d' : 'cycles'))}
                  title="Tap to swap main view"
                >
                  <div className="tss-pip-header">
                    <span>{mainEngine === 'cycles' ? 'LIVE 3D' : 'CYCLES'}</span>
                    <Maximize2 size={10} />
                  </div>
                  <div className="tss-pip-viewport">
                    {mainEngine === 'cycles' ? (
                      renderLive3DCanvas(true, exploded, sealPeeled, false, false)
                    ) : (
                      <CyclesCupStage
                        progressRef={scrollProgressRef}
                        staticMode={false}
                        exploded={exploded}
                        sealPeeled={sealPeeled}
                        accentColor={currentStageData.accent}
                        stageCallout=""
                      />
                    )}
                  </div>
                  <span className="tss-pip-footer">Swap ⤢</span>
                </div>
              </div>
            </div>

            {/* Column 3: Desktop Interactive Layer Scrubbing Rail */}
            <aside className="tss-stage-rail" aria-label="Cup layer assembly stages">
              <div className="tss-rail-header">
                <span>BUILD PROGRESS</span>
                <strong>{progressPct}%</strong>
              </div>
              <div className="tss-rail-bar-track">
                <div
                  className="tss-rail-bar-fill"
                  style={{
                    width: `${progressPct}%`,
                    background: currentStageData.accent,
                  }}
                />
              </div>
              <div className="tss-rail-list">
                {SCROLL_STAGES.map((st, idx) => {
                  const isDone = idx < activeStage;
                  const isCurrent = idx === activeStage;
                  const stAccent = resolveAccent(st);
                  return (
                    <button
                      key={st.id}
                      onClick={() => scrubToStage(idx)}
                      className={`tss-rail-item ${isCurrent ? 'is-current' : ''} ${isDone ? 'is-done' : ''}`}
                    >
                      <span
                        className="tss-rail-dot"
                        style={{
                          borderColor: isCurrent || isDone ? stAccent : 'var(--border-highlight)',
                          background: isCurrent ? stAccent : 'transparent',
                        }}
                      />
                      <span className="tss-rail-num">{st.number}</span>
                      <span className="tss-rail-label">{st.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              <button className="tss-rail-menu-cta" onClick={onExploreMenu}>
                Explore Full Menu →
              </button>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
