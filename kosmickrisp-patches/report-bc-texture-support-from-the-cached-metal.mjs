// SPDX-License-Identifier: MIT
// Report BC texture support from the cached Metal capability
// Upstream a00c384e826 gates BC image formats on supportsBCTextureCompression;
// this module keeps the feature table description.
export const id = "report-bc-texture-support-from-the-cached-metal";
export function apply({edit, edits}) {
  edit("docs/drivers/kosmickrisp/features.rst", source => source
    .replace("   * - Compressed and packed formats: ``textureCompressionBC``,\n       ``textureCompressionETC2``, ``textureCompressionASTC_LDR``,\n       ``VK_EXT_texture_compression_astc_hdr``, ``VK_EXT_4444_formats``\n     - Native: some packed formats use texture swizzles.\n     - Apple2 for ASTC and ETC/EAC, Apple9 for BC (some Apple7 and Apple8\n       devices); native on all families.\n     - —\n     - Always\n     - —\n",
      () => "   * - Compressed and packed formats: ``textureCompressionBC``,\n       ``textureCompressionETC2``, ``textureCompressionASTC_LDR``,\n       ``VK_EXT_texture_compression_astc_hdr``, ``VK_EXT_4444_formats``\n     - Native: some packed formats use texture swizzles. BC capabilities and\n       format reports follow the device's ``supportsBCTextureCompression``.\n     - Apple2 for ASTC and ETC/EAC, Apple9 for BC (some Apple7 and Apple8\n       devices); BC support is queried from the device.\n     - —\n     - Always\n     - —\n"));
}
