import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { ContactShadows, Sparkles, useGLTF } from '@react-three/drei';
import { createFrontBadgeTexture, createSealStripTexture } from '../utils/labelTextures';

// Draco-compressed copy made by `npm run optimize:model` (87 KB gzipped instead of 300 KB).
// The decoder is served from /draco/ on this site rather than from Google's CDN.
const CUP_MODEL_URL = '/models/sweet_spot_cup.draco.glb';
const DRACO_DECODER_PATH = '/draco/';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/**
 * Generates a tileable procedural bump texture for porous sponge cake, crumbs, & cookies
 * so the real-time 3D WebGL cup also has rich tactile surface relief.
 */
function createProceduralCrumbBump() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1 + Math.random() * 3.5;
    const shade = Math.floor(40 + Math.random() * 195);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

/**
 * Multi-angle golden-hour studio lighting (zero cube-portal overhead, instant Radeon GPU render).
 */
export function CupStudioLighting() {
  return (
    <>
      <hemisphereLight args={['#fff6ea', '#3b2116', 1.25]} />
      <ambientLight intensity={0.58} color="#fff5e8" />
      <directionalLight position={[4.2, 6.2, 5.2]} intensity={2.5} color="#fff4e2" />
      <directionalLight position={[-4.8, 3.2, 2.5]} intensity={1.55} color="#ffc98b" />
      <directionalLight position={[0.5, 3.8, -4.8]} intensity={1.95} color="#ffad66" />
      <pointLight position={[2.4, 1.4, 3.8]} intensity={1.25} color="#ffffff" />
      <pointLight position={[-2.2, -0.8, 2.8]} intensity={0.85} color="#ff6b84" />
    </>
  );
}

/**
 * Full Interactive 3D Sweet Spot Cup (supports both 6-stage progressive `mode="scroll"`
 * AND real-time ingredient customization `mode="customizer"`).
 */
export function SweetSpotCupModel({
  mode = 'customizer',
  scrollProgressRef = null,
  exploded = false,
  sealPeeled = false,
  customConfig = null,
  autoSpin = true,
}) {
  const gltf = useGLTF(CUP_MODEL_URL, DRACO_DECODER_PATH);
  const outerGroupRef = useRef();
  const cupSpinGroupRef = useRef();
  const explodeBlendRef = useRef(0);
  const peelBlendRef = useRef(0);

  const { clonedScene, refs } = useMemo(() => {
    const root = gltf.scene.clone(true);
    const badgeTex = createFrontBadgeTexture();
    const sealTex = createSealStripTexture();
    const crumbBump = createProceduralCrumbBump();

    const clearPetBodyMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#fffaf5'),
      transparent: true,
      opacity: 0.3,
      roughness: 0.05,
      metalness: 0.06,
      ior: 1.49,
      reflectivity: 0.96,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const clearPetDomeMat = clearPetBodyMat.clone();
    clearPetDomeMat.opacity = 0.25;

    const badgeMat = new THREE.MeshStandardMaterial({
      map: badgeTex,
      roughness: 0.54,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const sealMat = new THREE.MeshStandardMaterial({
      map: sealTex,
      roughness: 0.74,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const stageGroups = {};
    const stage1Cubes = [];
    const stage2Items = {};
    let stage3Compote = null;
    const stage3WallBerries = [];
    const stage3TopFruits = [];
    let stage4Fudge = null;
    const stage4Cookies = [];
    const stage5Nuts = [];
    const stage5Mints = [];
    const stage6Parts = {};

    root.traverse((obj) => {
      obj.userData.restPos = obj.position.clone();
      obj.userData.restRot = obj.rotation.clone();
      obj.userData.restScale = obj.scale.clone();

      if (obj.name.startsWith('Grp_')) {
        stageGroups[obj.name] = obj;
      }

      if (obj.isMesh) {
        obj.material = obj.material ? obj.material.clone() : new THREE.MeshStandardMaterial();

        if (obj.name === 'Cup_Body') {
          obj.material = clearPetBodyMat;
          obj.renderOrder = 10;
        } else if (obj.name === 'Cup_Dome_Lid') {
          obj.material = clearPetDomeMat;
          obj.renderOrder = 11;
        } else if (obj.name === 'Front_Badge' || obj.name === 'Top_Dome_Seal') {
          obj.material = badgeMat;
          obj.renderOrder = 13;
        } else if (obj.name === 'Seal_Strip') {
          obj.material = sealMat;
          obj.renderOrder = 12;
        } else if (obj.name.startsWith('Jute_Twine') || obj.name === 'Wooden_Spoon') {
          obj.renderOrder = 12;
        } else {
          obj.renderOrder = 2;
          // Add rich tactile bump/gloss upgrades to internal food meshes
          if (
            obj.name === 'Layer_CakeCrumb_Bed' ||
            obj.name.startsWith('Cake_Cube_') ||
            obj.name.includes('_Wafer_') ||
            obj.name.startsWith('Golden_Biscuit_')
          ) {
            obj.material.bumpMap = crumbBump;
            obj.material.bumpScale = 0.035;
          } else if (
            obj.name === 'Layer_Fruit_Compote' ||
            obj.name === 'Layer_Fudge_Ribbon' ||
            obj.name.startsWith('Strawberry_')
          ) {
            obj.material.roughness = 0.1;
          }
        }
      }

      if (obj.name === 'Layer_CakeCrumb_Bed') stage2Items.crumbBed = obj;
      if (obj.name.startsWith('Cake_Cube_')) stage1Cubes.push(obj);
      if (obj.name === 'Layer_Cream_Lower') stage2Items.creamLower = obj;
      if (obj.name === 'Layer_Cream_Core') stage2Items.creamCore = obj;
      if (obj.name === 'Layer_Cream_PipedSwirl') stage2Items.creamSwirl = obj;

      if (obj.name === 'Layer_Fruit_Compote') stage3Compote = obj;
      if (obj.name.startsWith('Strawberry_Wall_')) stage3WallBerries.push(obj);
      if (
        obj.name.startsWith('Blueberry_') ||
        obj.name.startsWith('Mango_Chunk_') ||
        obj.name.startsWith('Kiwi_Chunk_') ||
        obj.name.startsWith('Strawberry_Crown_')
      ) {
        stage3TopFruits.push(obj);
      }

      if (obj.name === 'Layer_Fudge_Ribbon') stage4Fudge = obj;
      if (
        obj.name.startsWith('Oreo_Cookie_01') ||
        obj.name.startsWith('Oreo_Cookie_02') ||
        obj.name.startsWith('Oreo_Cookie_03') ||
        obj.name.startsWith('Golden_Biscuit_') ||
        obj.name === 'Wafer_Stick_01'
      ) {
        if (!obj.name.includes('_Wafer_') && !obj.name.includes('_Cream')) {
          stage4Cookies.push(obj);
        }
      }

      if (obj.name.startsWith('Roasted_Almond_') || obj.name.startsWith('Pistachio_Shard_')) {
        stage5Nuts.push(obj);
      }
      if (obj.name.startsWith('Mint_Leaf_')) {
        stage5Mints.push(obj);
      }

      if (
        obj.name === 'Cup_Dome_Lid' ||
        obj.name === 'Seal_Strip' ||
        obj.name === 'Top_Dome_Seal' ||
        obj.name === 'Front_Badge' ||
        obj.name.startsWith('Jute_Twine_') ||
        obj.name === 'Wooden_Spoon'
      ) {
        stage6Parts[obj.name] = obj;
      }
    });

    return {
      clonedScene: root,
      refs: {
        stageGroups,
        stage1Cubes,
        stage2Items,
        stage3Compote,
        stage3WallBerries,
        stage3TopFruits,
        stage4Fudge,
        stage4Cookies,
        stage5Nuts,
        stage5Mints,
        stage6Parts,
      },
    };
  }, [gltf.scene]);

  useEffect(() => {
    if (!customConfig) return;
    clonedScene.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      if (obj.name === 'Layer_CakeCrumb_Bed' && customConfig.base) {
        obj.material.color.set(customConfig.base.crumbColor);
      }
      if (obj.name.startsWith('Cake_Cube_') && customConfig.base) {
        obj.material.color.set(customConfig.base.color);
      }
      if (
        (obj.name === 'Layer_Cream_Lower' ||
          obj.name === 'Layer_Cream_Core' ||
          obj.name === 'Layer_Cream_PipedSwirl') &&
        customConfig.cream
      ) {
        obj.material.color.set(customConfig.cream.color);
      }
      if (obj.name === 'Layer_Fruit_Compote' && customConfig.fruits) {
        obj.material.color.set(customConfig.fruits.compoteColor);
      }
      if (
        (obj.name.startsWith('Strawberry_') || obj.name.startsWith('Mango_Chunk_')) &&
        customConfig.fruits
      ) {
        obj.material.color.set(customConfig.fruits.fruitColor);
      }
      if (obj.name === 'Layer_Fudge_Ribbon' && customConfig.cookies) {
        obj.material.color.set(customConfig.cookies.fudgeColor);
      }
      if (obj.name.startsWith('Roasted_Almond_') && customConfig.nuts) {
        obj.material.color.set(customConfig.nuts.nutColor);
      }
      if (obj.name.startsWith('Pistachio_Shard_') && customConfig.nuts) {
        obj.material.color.set(customConfig.nuts.shardColor);
      }
    });
  }, [customConfig, clonedScene]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = state.clock.elapsedTime;

    explodeBlendRef.current = THREE.MathUtils.lerp(
      explodeBlendRef.current,
      exploded ? 1 : 0,
      dt * 5.5
    );
    peelBlendRef.current = THREE.MathUtils.lerp(
      peelBlendRef.current,
      sealPeeled ? 1 : 0,
      dt * 6.0
    );

    const exp = explodeBlendRef.current;
    const peel = peelBlendRef.current;

    // In scroll mode, `p` goes 0..1 with scroll; when exploded or sealPeeled is active, show full cup (p=1)
    const rawP = scrollProgressRef ? clamp01(scrollProgressRef.current) : 1.0;
    const p = mode === 'scroll' && !exploded && !sealPeeled ? rawP : 1.0;

    // Stage 1: Cake Crumb Bed (already 75% settled at p=0 so Stage 01 is immediately lush!) + 14 Sponge Cubes
    const crumbBed = refs.stage2Items.crumbBed;
    if (crumbBed) {
      const tCrumb = 0.75 + 0.25 * easeOutCubic(clamp01(p / 0.1));
      crumbBed.visible = true;
      crumbBed.scale.set(
        crumbBed.userData.restScale.x,
        crumbBed.userData.restScale.y * tCrumb,
        crumbBed.userData.restScale.z
      );
      crumbBed.position.y = crumbBed.userData.restPos.y - (1 - tCrumb) * 0.14;
    }

    refs.stage1Cubes.forEach((cube, i) => {
      const start = -0.04 + (i / Math.max(1, refs.stage1Cubes.length)) * 0.14;
      const t = clamp01((p - start) / 0.08);
      const eased = easeOutBack(t);
      cube.visible = t > 0.01;
      const s = Math.max(0.001, clamp01(t * 1.4));
      cube.scale.copy(cube.userData.restScale).multiplyScalar(s);
      cube.position.set(
        cube.userData.restPos.x,
        cube.userData.restPos.y + (1 - eased) * 1.55,
        cube.userData.restPos.z
      );
      cube.rotation.set(
        cube.userData.restRot.x + (1 - t) * 1.8,
        cube.userData.restRot.y + (1 - t) * 1.4,
        cube.userData.restRot.z
      );
    });

    // Stage 2: Whipped Mascarpone Cream & Piped Swirl (0.17 -> 0.35)
    const { creamLower, creamCore, creamSwirl } = refs.stage2Items;
    if (creamLower) {
      const tL = easeOutCubic(clamp01((p - 0.16) / 0.09));
      creamLower.visible = tL > 0.005;
      creamLower.scale.set(
        creamLower.userData.restScale.x * (0.88 + 0.12 * tL),
        creamLower.userData.restScale.y * Math.max(0.001, tL),
        creamLower.userData.restScale.z * (0.88 + 0.12 * tL)
      );
      creamLower.position.y = creamLower.userData.restPos.y - (1 - tL) * 0.2;
    }
    if (creamCore) {
      const tC = easeOutCubic(clamp01((p - 0.21) / 0.1));
      creamCore.visible = tC > 0.005;
      creamCore.scale.copy(creamCore.userData.restScale).multiplyScalar(Math.max(0.001, tC));
    }
    if (creamSwirl) {
      const rawTS = clamp01((p - 0.22) / 0.12);
      const tS = easeOutBack(rawTS);
      creamSwirl.visible = rawTS > 0.005;
      const sc = Math.max(0.001, tS);
      creamSwirl.scale.set(
        creamSwirl.userData.restScale.x * sc,
        creamSwirl.userData.restScale.y * sc,
        creamSwirl.userData.restScale.z * sc
      );
      creamSwirl.rotation.y = creamSwirl.userData.restRot.y + (1 - rawTS) * Math.PI * 1.5;
    }

    // Stage 3: Ruby Compote, Wall Strawberries & Orchard Fruits (0.35 -> 0.54)
    if (refs.stage3Compote) {
      const tComp = easeOutCubic(clamp01((p - 0.34) / 0.08));
      refs.stage3Compote.visible = tComp > 0.005;
      refs.stage3Compote.scale
        .copy(refs.stage3Compote.userData.restScale)
        .multiplyScalar(Math.max(0.001, tComp));
    }

    refs.stage3WallBerries.forEach((berry, i) => {
      const start = 0.36 + (i / Math.max(1, refs.stage3WallBerries.length)) * 0.07;
      const t = clamp01((p - start) / 0.065);
      const eased = easeOutBack(t);
      berry.visible = t > 0.01;
      berry.scale.copy(berry.userData.restScale).multiplyScalar(Math.max(0.001, clamp01(t * 1.3)));
      berry.position.y = berry.userData.restPos.y + (1 - eased) * 1.2;
    });

    refs.stage3TopFruits.forEach((fruit, i) => {
      const start = 0.41 + (i / Math.max(1, refs.stage3TopFruits.length)) * 0.08;
      const t = clamp01((p - start) / 0.06);
      const eased = easeOutBack(t);
      fruit.visible = t > 0.01;
      fruit.scale.copy(fruit.userData.restScale).multiplyScalar(Math.max(0.001, clamp01(t * 1.35)));
      fruit.position.y = fruit.userData.restPos.y + (1 - eased) * 1.75;
    });

    // Stage 4: Dark Fudge, Oreo Cookies & Golden Biscuits (0.54 -> 0.72)
    const showCookies = customConfig?.cookies ? customConfig.cookies.showCookies : true;
    if (refs.stage4Fudge) {
      const tFudge = easeOutCubic(clamp01((p - 0.54) / 0.08));
      refs.stage4Fudge.visible = tFudge > 0.005;
      refs.stage4Fudge.scale
        .copy(refs.stage4Fudge.userData.restScale)
        .multiplyScalar(Math.max(0.001, tFudge));
    }

    refs.stage4Cookies.forEach((cookie, i) => {
      const start = 0.57 + (i / Math.max(1, refs.stage4Cookies.length)) * 0.08;
      const t = showCookies ? clamp01((p - start) / 0.07) : 0;
      const eased = easeOutBack(t);
      cookie.visible = t > 0.01;
      cookie.scale.copy(cookie.userData.restScale).multiplyScalar(Math.max(0.001, clamp01(t * 1.25)));
      cookie.position.y = cookie.userData.restPos.y + (1 - eased) * 1.7;
    });

    // Stage 5: Roasted Almonds, Pistachios & Mint Crown (0.72 -> 0.87)
    const showNuts = customConfig?.nuts ? customConfig.nuts.showNuts : true;
    refs.stage5Nuts.forEach((nut, i) => {
      const start = 0.72 + (i / Math.max(1, refs.stage5Nuts.length)) * 0.09;
      const t = showNuts ? clamp01((p - start) / 0.055) : 0;
      const eased = easeOutBack(t);
      nut.visible = t > 0.01;
      nut.scale.copy(nut.userData.restScale).multiplyScalar(Math.max(0.001, clamp01(t * 1.35)));
      nut.position.y = nut.userData.restPos.y + (1 - eased) * 1.6;
    });

    refs.stage5Mints.forEach((mint, i) => {
      const start = 0.8 + i * 0.025;
      const t = clamp01((p - start) / 0.06);
      const eased = easeOutBack(t);
      mint.visible = t > 0.01;
      mint.scale.copy(mint.userData.restScale).multiplyScalar(Math.max(0.001, eased));
      mint.position.y = mint.userData.restPos.y + (1 - eased) * 0.85;
    });

    // Stage 6: Dome Lid, Seal Strip, Badge, Jute Twine & Birch Spoon (0.87 -> 1.00)
    const {
      Cup_Dome_Lid: domeLid,
      Seal_Strip: sealStrip,
      Top_Dome_Seal: topCap,
      Front_Badge: frontBadge,
      Jute_Twine_Ring_01: twine1,
      Jute_Twine_Ring_02: twine2,
      Jute_Twine_Bow_Up: bowUp,
      Jute_Twine_Bow_Down: bowDown,
      Wooden_Spoon: spoon,
    } = refs.stage6Parts;

    const tDome = easeOutCubic(clamp01((p - 0.87) / 0.065));
    const tSeal = easeOutCubic(clamp01((p - 0.91) / 0.06));
    const tTwine = easeOutBack(clamp01((p - 0.92) / 0.06));
    const tSpoon = easeOutBack(clamp01((p - 0.93) / 0.065));

    const peelLiftY = peel * 1.15;
    const peelTiltX = -peel * 0.32;

    if (domeLid) {
      domeLid.visible = tDome > 0.01;
      domeLid.position.y = domeLid.userData.restPos.y + (1 - tDome) * 1.9 + peelLiftY;
      domeLid.rotation.x = domeLid.userData.restRot.x + peelTiltX;
    }
    if (sealStrip) {
      sealStrip.visible = tSeal > 0.01;
      sealStrip.position.y = sealStrip.userData.restPos.y + (1 - tSeal) * 1.9 + peelLiftY * 1.15;
      sealStrip.rotation.x = sealStrip.userData.restRot.x + peelTiltX * 1.2;
    }
    if (topCap) {
      topCap.visible = tSeal > 0.01;
      topCap.position.y = topCap.userData.restPos.y + (1 - tSeal) * 1.95 + peelLiftY * 1.15;
      topCap.rotation.x = topCap.userData.restRot.x + peelTiltX * 1.2;
    }
    if (frontBadge) {
      frontBadge.visible = tSeal > 0.01;
      const sb = Math.max(0.001, easeOutBack(clamp01((p - 0.91) / 0.06)));
      frontBadge.scale.copy(frontBadge.userData.restScale).multiplyScalar(sb);
      frontBadge.position.z = frontBadge.userData.restPos.z + (1 - tSeal) * 0.4;
    }

    [twine1, twine2, bowUp, bowDown].forEach((tw) => {
      if (!tw) return;
      tw.visible = tTwine > 0.01;
      const cinch = 1 + (1 - clamp01((p - 0.92) / 0.06)) * 0.32;
      tw.scale.set(
        tw.userData.restScale.x * cinch,
        tw.userData.restScale.y,
        tw.userData.restScale.z * cinch
      );
    });

    if (spoon) {
      spoon.visible = tSpoon > 0.01;
      spoon.position.y = spoon.userData.restPos.y + (1 - tSpoon) * 1.85;
      spoon.position.x = spoon.userData.restPos.x + peel * 0.14;
    }

    const groupOffsets = {
      Grp_00_Vessel: -0.72,
      Grp_01_CakeBase: -0.42,
      Grp_02_CreamVelvet: -0.04,
      Grp_03_FruitsBerries: 0.38,
      Grp_04_CookiesBiscuits: 0.78,
      Grp_05_NutsCrown: 1.14,
      Grp_06_PackagingSeal: 1.54,
    };
    Object.entries(groupOffsets).forEach(([gName, offset]) => {
      const grp = refs.stageGroups[gName];
      if (grp) {
        grp.position.y = grp.userData.restPos.y + exp * offset;
      }
    });

    if (outerGroupRef.current && cupSpinGroupRef.current) {
      outerGroupRef.current.position.y = -0.3 + Math.sin(elapsed * 1.5) * 0.04 - exp * 0.25;
      if (mode === 'scroll') {
        const targetRotY = Math.sin(rawP * Math.PI) * 1.15 + (state.pointer.x || 0) * 0.28;
        const lookInside = Math.sin(clamp01(rawP / 0.92) * Math.PI) * 0.24;
        cupSpinGroupRef.current.rotation.y = THREE.MathUtils.lerp(
          cupSpinGroupRef.current.rotation.y,
          targetRotY,
          dt * 4.5
        );
        cupSpinGroupRef.current.rotation.x = THREE.MathUtils.lerp(
          cupSpinGroupRef.current.rotation.x,
          0.06 + lookInside,
          dt * 4.5
        );
      } else if (autoSpin) {
        cupSpinGroupRef.current.rotation.y += dt * 0.38;
      }
    }
  });

  return (
    <group ref={outerGroupRef} scale={0.98}>
      <group ref={cupSpinGroupRef}>
        <primitive object={clonedScene} />
      </group>
      <Sparkles
        count={32}
        scale={[3.2, 3.6, 3.2]}
        size={2.1}
        speed={0.35}
        opacity={0.45}
        color="#ffd79a"
      />
      <ContactShadows
        position={[0, -1.35, 0]}
        opacity={0.55}
        scale={4.5}
        blur={2.2}
        far={3.0}
        color="#120804"
      />
    </group>
  );
}

useGLTF.preload(CUP_MODEL_URL, DRACO_DECODER_PATH);
