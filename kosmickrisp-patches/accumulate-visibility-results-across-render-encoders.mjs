// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0124 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Accumulate visibility results across render encoders
export const id = "accumulate-visibility-results-across-render-encoders";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/bridge/mtl_render_state.m", source => source
    .replace("      if (desc.visibilityResultBuffer != (id<MTLBuffer>)visibility)\n         desc.visibilityResultBuffer = (id<MTLBuffer>)visibility;\n",
      () => "      if (desc.visibilityResultBuffer != (id<MTLBuffer>)visibility)\n         desc.visibilityResultBuffer = (id<MTLBuffer>)visibility;\n      /* Vulkan resets individual query slots explicitly. One query can span\n       * several encoders, even within a single multisampled rendering. */\n      if (visibility && desc.visibilityResultType != MTLVisibilityResultTypeAccumulate)\n         desc.visibilityResultType = MTLVisibilityResultTypeAccumulate;\n")
    .replace("      if (desc.visibilityResultBuffer != buffer)\n         desc.visibilityResultBuffer = buffer;\n",
      () => "      if (desc.visibilityResultBuffer != buffer)\n         desc.visibilityResultBuffer = buffer;\n      /* Vulkan resets individual query slots explicitly. One query can span\n       * several encoders, even within a single multisampled rendering. */\n      if (buffer && desc.visibilityResultType != MTLVisibilityResultTypeAccumulate)\n         desc.visibilityResultType = MTLVisibilityResultTypeAccumulate;\n"));
}
