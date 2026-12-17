// SPDX-License-Identifier: MIT
// Key fragment shaders by their input attachment color map.
export const id = "key-fragment-shaders-by-their-input-attachment-color-map";
export function apply({edit}) {
  edit("src/kosmickrisp/vulkan/kk_shader.c", source => source
    .replace("   uint8_t depth_input_att;\n   uint8_t stencil_input_att;\n",
      () => "   uint8_t depth_input_att;\n   uint8_t stencil_input_att;\n   /* Native color input reads are lowered to the color attachments this map\n    * selects, so shaders with different static maps differ. */\n   uint8_t input_color_map[MESA_VK_MAX_COLOR_ATTACHMENTS];\n   uint8_t input_color_attachment_count;\n")
    .replace("   key->dynamic_input_attachment_map =\n      BITSET_TEST(state->dynamic, MESA_VK_DYNAMIC_INPUT_ATTACHMENT_MAP);\n",
      () => "   key->dynamic_input_attachment_map =\n      BITSET_TEST(state->dynamic, MESA_VK_DYNAMIC_INPUT_ATTACHMENT_MAP);\n   if (state->ial) {\n      memcpy(key->input_color_map, state->ial->color_map,\n             sizeof(key->input_color_map));\n      key->input_color_attachment_count = state->ial->color_attachment_count;\n   }\n"));
}
