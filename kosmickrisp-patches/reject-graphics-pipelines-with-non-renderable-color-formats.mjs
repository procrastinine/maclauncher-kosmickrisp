// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0101 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Reject graphics pipelines with a non-renderable color attachment format
export const id = "reject-graphics-pipelines-with-non-renderable-color-formats";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_shader.c", source => source
    .replace("#include \"vk_format.h\"\n",
      () => "#include \"kk_image.h\"\n#include \"vk_enum_to_str.h\"\n#include \"vk_format.h\"\n")
    .replace("static VkResult\nkk_compile_shaders_native(struct vk_device *device, uint32_t shader_count,\n",
      () => "/* Metal aborts the process when a render pipeline names a color attachment\n * format it cannot render to. The driver does not report COLOR_ATTACHMENT for\n * such formats, so a pipeline declaring one is invalid input: its creation\n * fails instead of dropping or substituting the attachment. */\nstatic VkResult\nkk_check_color_attachment_formats(struct kk_device *dev,\n                                  const struct vk_graphics_pipeline_state *state)\n{\n   if (state == NULL || state->rp == NULL ||\n       !vk_render_pass_state_has_attachment_info(state->rp))\n      return VK_SUCCESS;\n   struct kk_physical_device *pdev = kk_device_physical(dev);\n   for (uint32_t i = 0u; i < state->rp->color_attachment_count; ++i) {\n      const VkFormat format = state->rp->color_attachment_formats[i];\n      if (format == VK_FORMAT_UNDEFINED)\n         continue;\n      const VkFormatFeatureFlags2 features =\n         kk_get_image_format_features(pdev, format, VK_IMAGE_TILING_OPTIMAL, 0);\n      if (features & VK_FORMAT_FEATURE_2_COLOR_ATTACHMENT_BIT)\n         continue;\n      mesa_loge(\"KosmicKrisp: graphics pipeline rejected: color attachment %u \"\n                \"has format %s, which is not color renderable\",\n                i, vk_Format_to_str(format));\n      return vk_error(dev, VK_ERROR_INVALID_SHADER_NV);\n   }\n   return VK_SUCCESS;\n}\n\nstatic VkResult\nkk_compile_shaders_native(struct vk_device *device, uint32_t shader_count,\n")
    .replace("   struct kk_physical_device *pdev = kk_device_physical(dev);\n\n   kk_feature_key features = kk_make_feature_key(enabled_features, pdev);\n   if (sparse_modes & KK_SPARSE_BUFFER)\n",
      () => "   struct kk_physical_device *pdev = kk_device_physical(dev);\n\n   result = kk_check_color_attachment_formats(dev, state);\n   if (result != VK_SUCCESS) {\n      for (uint32_t i = 0u; i < shader_count; ++i)\n         ralloc_free(infos[i].nir);\n      memset(shaders_out, 0, shader_count * sizeof(*shaders_out));\n      return result;\n   }\n\n   kk_feature_key features = kk_make_feature_key(enabled_features, pdev);\n   if (sparse_modes & KK_SPARSE_BUFFER)\n"));
}
