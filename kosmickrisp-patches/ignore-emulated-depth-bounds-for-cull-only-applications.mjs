// SPDX-License-Identifier: MIT
// Ignore emulated depth bounds for applications that use the test only to cull.
export const id = "ignore-emulated-depth-bounds-for-cull-only-applications";
export function apply({edit}) {
  edit("src/kosmickrisp/vulkan/kk_depth_bounds.h", source => source
    .replace("#include \"kk_physical_device.h\"\n",
      () => "#include \"kk_physical_device.h\"\n#include \"kk_instance.h\"\n")
    .replace("static inline bool\nkk_depth_bounds_emulated(const struct kk_device *dev)\n{\n   return dev->vk.enabled_features.depthBounds &&\n      !kk_depth_bounds_native(kk_device_physical(dev));\n}\n",
      () => "/* The kk_fake_depth_bounds drirc option lists applications that use the\n * depth bounds test only to cull work and render correctly without it. On\n * families without the native test those applications draw without the\n * emulated transaction; Apple10 keeps the native test. */\nstatic inline bool\nkk_depth_bounds_ignored(const struct kk_physical_device *pdev)\n{\n   const struct kk_instance *instance =\n      container_of(pdev->vk.instance, const struct kk_instance, vk);\n   return !kk_depth_bounds_native(pdev) &&\n      instance->drirc.misc.fake_depth_bounds;\n}\n\nstatic inline bool\nkk_depth_bounds_emulated(const struct kk_device *dev)\n{\n   const struct kk_physical_device *pdev = kk_device_physical(dev);\n   return dev->vk.enabled_features.depthBounds &&\n      !kk_depth_bounds_native(pdev) && !kk_depth_bounds_ignored(pdev);\n}\n")
    .replace("   return enabled->depthBounds && !kk_depth_bounds_native(pdev) && state &&\n",
      () => "   return enabled->depthBounds && !kk_depth_bounds_native(pdev) &&\n      !kk_depth_bounds_ignored(pdev) && state &&\n"));
  edit("src/kosmickrisp/vulkan/kk_physical_device.c", source => source
    .replace("   kk_emulation_apply(getenv(\"KK_EMULATION\"), pdev->info.gpu_apple_family, &supported_extensions,\n                       &supported_features, &properties, &behavior);\n",
      () => "   kk_emulation_apply(getenv(\"KK_EMULATION\"), pdev->info.gpu_apple_family, &supported_extensions,\n                       &supported_features, &properties, &behavior);\n   /* kk_fake_depth_bounds applications draw without the emulated test on\n    * families without the native one (kk_depth_bounds_ignored), so every mode\n    * reports the feature to them. */\n   if (instance->drirc.misc.fake_depth_bounds)\n      supported_features.depthBounds = true;\n"));
}
