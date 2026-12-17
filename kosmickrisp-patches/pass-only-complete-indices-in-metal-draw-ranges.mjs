// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0113 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Pass only complete indices in Metal draw ranges
export const id = "pass-only-complete-indices-in-metal-draw-ranges";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_cmd_draw.c", source => source
    .replace("#include \"vulkan/runtime/vk_render_pass.h\"\n",
      () => "#include \"util/u_math.h\"\n#include \"vulkan/runtime/vk_render_pass.h\"\n")
    .replace("   VK_FROM_HANDLE(kk_cmd_buffer, cmd, commandBuffer);\n\n   cmd->state.gfx.index.gpu.addr = pInfo->addressRange.address;\n   cmd->state.gfx.index.gpu.range = pInfo->addressRange.size;\n   cmd->state.gfx.index.bytes_per_index =\n      vk_index_type_to_bytes(pInfo->indexType);\n",
      () => "   VK_FROM_HANDLE(kk_cmd_buffer, cmd, commandBuffer);\n\n   const uint8_t bytes_per_index = vk_index_type_to_bytes(pInfo->indexType);\n\n   /* Vulkan's implicit range can end in bytes that do not form an index.\n    * Metal requires indexBufferLength to be a multiple of the index size. */\n   cmd->state.gfx.index.gpu.addr = pInfo->addressRange.address;\n   cmd->state.gfx.index.gpu.range =\n      ROUND_DOWN_TO(pInfo->addressRange.size, bytes_per_index);\n   cmd->state.gfx.index.bytes_per_index = bytes_per_index;\n"));
}
