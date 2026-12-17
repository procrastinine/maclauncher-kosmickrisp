// SPDX-License-Identifier: MIT
// Preserve sample-only image format capabilities
export const id = "preserve-sample-only-image-format-capabilities";
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_format.c", source => source
    .replace("#define MTL_FMT_NATIVE_FAMILY(format, capabilities, texel_buffer_capabilities, \\\n                              family)                                          \\\n   [PIPE_FORMAT_##format] = {.mtl_pixel_format = MTL_PIXEL_FORMAT_##format,    \\\n                             MTL_SWIZZLE_IDENTITY,                             \\\n                             capabilities,                                     \\\n                             texel_buffer_capabilities,                        \\\n                             .is_native = 1,                                   \\\n                             .gpu_family = family}\n",
      () => "/* Native texel-buffer formats without image capabilities. Image format\n * queries skip these entries, so sample-only image formats keep their own\n * capabilities. */\n#define MTL_FMT_TEXEL_BUFFER_NATIVE_FAMILY(format, capabilities,               \\\n                                           texel_buffer_capabilities, family)  \\\n   [PIPE_FORMAT_##format] = {.mtl_pixel_format = MTL_PIXEL_FORMAT_##format,    \\\n                             MTL_SWIZZLE_IDENTITY,                             \\\n                             capabilities,                                     \\\n                             texel_buffer_capabilities,                        \\\n                             .is_native = 1,                                   \\\n                             .gpu_family = family,                             \\\n                             .texel_buffer_only = 1}\n")
    .replaceAll("MTL_FMT_NATIVE_FAMILY(", "MTL_FMT_TEXEL_BUFFER_NATIVE_FAMILY("));
  edit("src/kosmickrisp/vulkan/kk_format.h", source => source
    .replace("   } texel_buffer;\n   uint8_t is_native  : 1;\n   uint8_t gpu_family : 5;\n};\n\nstatic inline bool\n",
      () => "   } texel_buffer;\n   uint8_t is_native  : 1;\n   uint8_t gpu_family : 5;\n   uint8_t texel_buffer_only : 1;\n};\n\nstatic inline bool\n"));
  edit("src/kosmickrisp/vulkan/kk_image.c", source => source
    .replace("   /* Some formats require a minimum GPU family, or may be texel buffer only */\n   if (pdev->info.gpu_apple_family < va_format->gpu_family ||\n       va_format->image_feats == 0)\n      return 0;\n",
      () => "   /* Some formats require a minimum GPU family, or may be texel buffer only */\n   if (pdev->info.gpu_apple_family < va_format->gpu_family ||\n       va_format->texel_buffer_only)\n      return 0;\n"));
}
