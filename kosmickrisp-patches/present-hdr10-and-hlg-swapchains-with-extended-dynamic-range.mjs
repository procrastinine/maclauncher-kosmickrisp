// SPDX-License-Identifier: MIT
// Present HDR10 and HLG swapchains with extended dynamic range.
export const id = "present-hdr10-and-hlg-swapchains-with-extended-dynamic-range";
export function apply({edit}) {
  edit("src/vulkan/wsi/wsi_common_metal_layer.m", source => source
    .replace("      metal_layer.colorspace = cg_color_space;\n      metal_layer.wantsExtendedDynamicRangeContent = wants_edr && vk_format_is_float(format);\n",
      () => "      /* PQ and HLG encode high dynamic range in their transfer function, so\n       * their 10-bit unorm images need extended dynamic range as much as float\n       * images do; without it the compositor shows them clipped to SDR. HLG is\n       * scene-referred and takes the system's HLG tone mapping. PQ keeps the\n       * metadata vkSetHdrMetadataEXT gives it. */\n      bool previous_hlg = false;\n      CGColorSpaceRef previous_color_space = metal_layer.colorspace;\n      if (previous_color_space) {\n         CFStringRef previous_name = CGColorSpaceGetName(previous_color_space);\n         previous_hlg = previous_name &&\n            CFEqual(previous_name, kCGColorSpaceITUR_2100_HLG);\n      }\n      const bool encoded_hdr = color_space == VK_COLOR_SPACE_HDR10_ST2084_EXT ||\n                               color_space == VK_COLOR_SPACE_HDR10_HLG_EXT;\n\n      metal_layer.colorspace = cg_color_space;\n      metal_layer.wantsExtendedDynamicRangeContent =\n         wants_edr && (encoded_hdr || vk_format_is_float(format));\n      if (color_space == VK_COLOR_SPACE_HDR10_HLG_EXT)\n         metal_layer.EDRMetadata = [CAEDRMetadata HLGMetadata];\n      else if (previous_hlg)\n         metal_layer.EDRMetadata = nil;\n"));
  edit("docs/drivers/kosmickrisp/features.rst", source => source
    .replace("     - Native. All but ``VK_EXT_hdr_metadata`` are advertised only in builds\n       with the window-system platform.\n",
      () => "     - Native. All but ``VK_EXT_hdr_metadata`` are advertised only in builds\n       with the window-system platform. HDR10 (PQ) and HLG swapchains present\n       with extended dynamic range in 10-bit and float formats; HLG takes the\n       system's HLG tone mapping.\n"));
}
