// Makes a Draco-compressed copy of the 3D cup for the website, and copies the Draco
// decoder next to it so the site does not depend on Google's CDN for it.
//
//   public/models/sweet_spot_cup.glb        original from blender/build_sweet_spot_3d.py
//                                           (the Blender scripts read this one back in)
//   public/models/sweet_spot_cup.draco.glb  compressed copy the site loads
//   public/draco/                           decoder the browser uses to unpack it
//
// Run after re-exporting the model from Blender:  npm run optimize:model
//
// Draco is used rather than meshopt quantization on purpose: quantization rewrites each
// part's node transform, which moves the pivot points that the lid peel, cube tumble and
// cream-rise animations in SweetSpotCup3D.jsx scale and rotate around. Draco only
// compresses the vertex data, so every node keeps its exact position, rotation and scale.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = path.join(root, 'public', 'models', 'sweet_spot_cup.glb');
const output = path.join(root, 'public', 'models', 'sweet_spot_cup.draco.glb');
const decoderOut = path.join(root, 'public', 'draco');

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.encoder': await draco3d.createEncoderModule(),
  'draco3d.decoder': await draco3d.createDecoderModule(),
});

const doc = await io.read(input);
await doc.transform(
  draco({
    method: 'edgebreaker',
    quantizePosition: 14,
    quantizeNormal: 10,
    quantizeTexcoord: 12,
  })
);
await io.write(output, doc);

// three.js ships the glTF-only build of the decoder; DRACOLoader fetches the wasm pair,
// and falls back to draco_decoder.js only in browsers without WebAssembly.
const require = createRequire(import.meta.url);
const decoderSrc = path.join(path.dirname(require.resolve('three')), '..', 'examples', 'jsm', 'libs', 'draco', 'gltf');
fs.mkdirSync(decoderOut, { recursive: true });
for (const file of ['draco_wasm_wrapper.js', 'draco_decoder.wasm', 'draco_decoder.js']) {
  fs.copyFileSync(path.join(decoderSrc, file), path.join(decoderOut, file));
}

const kb = (p) => `${Math.round(fs.statSync(p).size / 1024)} KB`;
console.log(`sweet_spot_cup.glb ${kb(input)} -> sweet_spot_cup.draco.glb ${kb(output)}`);
console.log(`decoder copied to public/draco/`);
