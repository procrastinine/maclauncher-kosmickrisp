// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0122 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Isolate set zero during internal blits and resolves
export const id = "isolate-meta-set-zero-push-descriptors";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_cmd_meta.c", source => source
    .replace("   struct kk_buffer_address desc0_set_addr;\n   bool has_push_desc0;\n",
      () => "   struct kk_buffer_address desc0_set_addr;\n   bool push0_dirty;\n")
    .replace("   save->desc0 = desc->sets[0];\n   save->has_push_desc0 = desc->push[0];\n   if (save->has_push_desc0)\n      save->push_desc0 = desc->push[0];\n",
      () => "   save->desc0 = desc->sets[0];\n   save->push_desc0 = desc->push[0];\n   save->desc0_set_addr = (struct kk_buffer_address){\n      .base_addr = desc->root.sets[0],\n      .size = desc->set_sizes[0],\n   };\n   save->push0_dirty = desc->push_dirty & BITFIELD_BIT(0);\n   /* Blits and resolves push their own set zero. Writing it through the\n    * application's push storage would replace the application's descriptor\n    * bytes, so internal pushes allocate separate storage (heap, because push\n    * storage grows with vk_realloc); kk_meta_end frees it. */\n   desc->push[0] = NULL;\n   desc->push_dirty &= ~BITFIELD_BIT(0);\n")
    .replace("   if (save->desc0) {\n      desc->sets[0] = save->desc0;\n      desc->root.sets[0] = save->desc0->addr;\n      desc->set_sizes[0] = save->desc0->size;\n      desc->push_dirty &= ~BITFIELD_BIT(0);\n   } else if (save->has_push_desc0) {\n      desc->push[0] = save->push_desc0;\n      desc->push_dirty |= BITFIELD_BIT(0);\n   }\n",
      () => "   /* Restore set zero exactly: the bound set or push storage, its uploaded\n    * address and size, and a pending upload, without uploading again. */\n   if (desc->push[0] != save->push_desc0)\n      vk_free(&cmd->vk.pool->alloc, desc->push[0]);\n   desc->sets[0] = save->desc0;\n   desc->push[0] = save->push_desc0;\n   desc->root.sets[0] = save->desc0_set_addr.base_addr;\n   desc->set_sizes[0] = save->desc0_set_addr.size;\n   desc->push_dirty &= ~BITFIELD_BIT(0);\n   if (save->push0_dirty)\n      desc->push_dirty |= BITFIELD_BIT(0);\n"));
}
