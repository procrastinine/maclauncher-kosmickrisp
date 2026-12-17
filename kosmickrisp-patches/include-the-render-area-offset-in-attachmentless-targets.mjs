// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0123 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Include the render-area offset in attachmentless render targets
export const id = "include-the-render-area-offset-in-attachmentless-targets";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_cmd_draw.c", source => source
    .replace("      framebuffer_extent.width = MAX2(render->area.extent.width, 1u);\n      framebuffer_extent.height = MAX2(render->area.extent.height, 1u);\n      mtl_render_pass_descriptor_set_render_target_width(\n         pass_descriptor, framebuffer_extent.width);\n      mtl_render_pass_descriptor_set_render_target_height(\n         pass_descriptor, framebuffer_extent.height);\n",
      () => "      framebuffer_extent.width = MAX2(render->area.extent.width, 1u);\n      framebuffer_extent.height = MAX2(render->area.extent.height, 1u);\n      /* Metal validates scissors against absolute target bounds, also\n       * without attachments, so the target includes the area's offset. */\n      mtl_render_pass_descriptor_set_render_target_width(\n         pass_descriptor, render->area.offset.x + framebuffer_extent.width);\n      mtl_render_pass_descriptor_set_render_target_height(\n         pass_descriptor, render->area.offset.y + framebuffer_extent.height);\n"));
}
