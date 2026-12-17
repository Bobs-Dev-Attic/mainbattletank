// Freeing what the graphics card holds for models that are gone. three.js keeps a model's
// geometry (and, for a skinned soldier or civilian, its skeleton's bone texture) on the GPU until
// it is disposed; taking the model out of the scene is not enough. Every vehicle, Hind, soldier
// and civilian is built with geometry of its own, so without this each mission left a few hundred
// buffers and textures behind, and a phone ran out of graphics memory a few missions in.
// Disposing something still in use elsewhere is harmless: three.js uploads it again when it is
// next drawn.

/** The geometries and skeletons in an object tree, added to set. */
export function gpuParts(root, set = new Set()) {
  if (!root) return set;
  root.traverse((o) => {
    if (o.geometry) set.add(o.geometry);
    if (o.isSkinnedMesh && o.skeleton) set.add(o.skeleton);
  });
  return set;
}

/** Free a model taken out of the scene for good. */
export function freeGPU(root) {
  for (const p of gpuParts(root)) p.dispose();
}

/** Free everything in before that the scene no longer holds. */
export function freeGone(before, scene) {
  const keep = gpuParts(scene);
  let n = 0;
  for (const p of before) if (!keep.has(p)) { p.dispose(); n++; }
  return n;
}
