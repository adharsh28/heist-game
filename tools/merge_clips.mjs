// Copies every clip of the motion library onto one character, so that Blender imports them as bone animation.
// node tools/merge_clips.mjs out.glb
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { mergeDocuments, unpartition } from '@gltf-transform/functions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), M = new URL('../public/assets/models/', import.meta.url).pathname;
const d = await io.read(M + 'characters/kabir.glb'), names = new Map(d.getRoot().listNodes().map(n => [n.getName(), n])), scene = d.getRoot().listScenes()[0], lib = await io.read(M + 'animations/motion_library.glb');
mergeDocuments(d, lib); for (const a of d.getRoot().listAnimations()) for (const c of a.listChannels()) { const n = names.get(c.getTargetNode()?.getName()); if (n) c.setTargetNode(n); else c.dispose(); }
for (const s of d.getRoot().listScenes()) if (s !== scene) { s.listChildren().forEach(n => n.dispose()); s.dispose(); } d.getRoot().setDefaultScene(scene); await d.transform(unpartition()); await io.write(process.argv[2], d); console.log(d.getRoot().listAnimations().length, 'clips');
