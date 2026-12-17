// SPDX-License-Identifier: MIT
// Keep workaround 19 in the indirect geometry compute kernels
// Mesa applies KK_WORKAROUND_19 (M1/M2 indirect dispatch spilling) to the stage
// feeding a geometry shader. Here those stages and the geometry kernels are
// compute, object or mesh functions; only compute kernels take the threadgroup
// argument, and the geometry auxiliary kernel receives the same option.
export const id = "work-around-compute-dispatch-spilling-issue-on-m1";
export function apply({edit, edits}) {
  edit("src/kosmickrisp/compiler/nir_to_msl.c", source => source
    .replace("emit_inputs(struct nir_to_msl_ctx *ctx, nir_shader *shader,\n            enum msl_parameter_mode mode)\n{\n   if (shader->info.stage == MESA_SHADER_FRAGMENT)\n",
      () => "emit_inputs(struct nir_to_msl_ctx *ctx, nir_shader *shader,\n            enum msl_parameter_mode mode)\n{\n   /* KK_WORKAROUND_19: only compute kernels take the threadgroup argument. */\n   if (shader->info.stage == MESA_SHADER_COMPUTE &&\n       !(ctx->disabled_workarounds & BITFIELD64_BIT(19)))\n      emit_parameter(ctx, \"threadgroup uint32_t *kk_wa19_tg\", \"kk_wa19_tg\",\n                     \"threadgroup(0)\", mode, true);\n   if (shader->info.stage == MESA_SHADER_FRAGMENT)\n")
    .replace("   P(&ctx, \"{\\n\");\n   ctx.indentlevel++;\n   if (options->raster_module == MSL_RASTER_WRAPPER) {\n",
      () => "   P(&ctx, \"{\\n\");\n   ctx.indentlevel++;\n   /* KK_WORKAROUND_19 keeps indirect-dispatch spill storage valid on M1/M2. */\n   if (shader->info.stage == MESA_SHADER_COMPUTE &&\n       !(ctx.disabled_workarounds & BITFIELD64_BIT(19))) {\n      P_IND(&ctx, \"if (buf0.contents[0] == 0xFFFFFFFFFFFFFFFFul) {\\n\"\n                  \"    kk_wa19_tg[0] = 1u;\\n\"\n                  \"    threadgroup_barrier(mem_flags::mem_threadgroup);\\n\"\n                  \"    *(device uint *)(buf0.contents[0]) = kk_wa19_tg[1];\\n\"\n                  \"}\\n\");\n   }\n   if (options->raster_module == MSL_RASTER_WRAPPER) {\n"));
  edit("src/kosmickrisp/vulkan/kk_cmd_draw.c", source => source
    .replace("   return kk_cmd_sampler_compute_pipeline(cmd, shader, pipeline);\n}\n\n#include \"kk_polygon_command.h\"\n",
      () => "   return kk_cmd_sampler_compute_pipeline(cmd, shader, pipeline);\n}\n\n/* KK_WORKAROUND_19: threadgroup storage for the indirect geometry kernels. */\nstatic void\nkk_gs_spill_memory(struct kk_cmd_buffer *cmd, mtl_compute_encoder *enc)\n{\n   const struct kk_physical_device *pdev = kk_device_physical(kk_cmd_buffer_device(cmd));\n   if (!(pdev->settings.disabled_workarounds & BITFIELD64_BIT(19)))\n      mtl_set_threadgroup_memory_length(enc, 16u, 0u);\n}\n\n#include \"kk_polygon_command.h\"\n")
    .replace("   struct mtl_size local_size = {KK_POLY_WG_SIZE, 1, 1};\n\n   KK_CMD_BARRIER(cmd, mtl_barrier_after_encoder_stages, enc, MTL_STAGE_DISPATCH, MTL_STAGE_DISPATCH,\n",
      () => "   struct mtl_size local_size = {KK_POLY_WG_SIZE, 1, 1};\n   kk_gs_spill_memory(cmd, enc);\n\n   KK_CMD_BARRIER(cmd, mtl_barrier_after_encoder_stages, enc, MTL_STAGE_DISPATCH, MTL_STAGE_DISPATCH,\n")
    .replace("      enc = cs_get_compute(cmd);\n      if (vs->info.gs_aux_mask & BITFIELD_BIT(1)) {\n",
      () => "      enc = cs_get_compute(cmd);\n      kk_gs_spill_memory(cmd, enc);\n      if (vs->info.gs_aux_mask & BITFIELD_BIT(1)) {\n"));
  edit("src/kosmickrisp/vulkan/kk_shader.c", source => source
    .replace("      /* KK_WORKAROUND_19: diagnostic-only triangle-merge comparison. */\n      if (!ms_bug_present &&\n          !(pdev->settings.disabled_workarounds & BITFIELD64_BIT(19)))\n         NIR_PASS(_, nir, msl_disable_triangle_merge);\n",
      () => "      if (!ms_bug_present)\n         NIR_PASS(_, nir, msl_disable_triangle_merge);\n")
    .replace("   if (!opts || !opts->apply_wa19)\n      translate_options.disabled_workarounds |= BITFIELD64_BIT(19);\n",
      () => "   if (!(opts && opts->apply_wa19 && nir->info.stage == MESA_SHADER_COMPUTE))\n      translate_options.disabled_workarounds |= BITFIELD64_BIT(19);\n")
    .replace("   static const struct kk_compile_options defaults;\n   if (!opts)\n      opts = &defaults;\n   const bool pixel_envelope = opts->pixel_envelope;\n",
      () => "   static const struct kk_compile_options defaults;\n   if (!opts)\n      opts = &defaults;\n   /* KK_WORKAROUND_19: the stage feeding a geometry shader and the geometry\n    * kernels run as indirect compute dispatches. */\n   struct kk_compile_options stage_options = *opts;\n   stage_options.apply_wa19 =\n      apply_wa19 && nir->info.next_stage == MESA_SHADER_GEOMETRY;\n   opts = &stage_options;\n   struct kk_compile_options gs_options = *opts;\n   gs_options.apply_wa19 = apply_wa19;\n   const bool pixel_envelope = opts->pixel_envelope;\n")
    .replace("         kk_compile_msl_options(dev, aux[i], state, &shader->gs_aux[i],\n                                opts, NULL, NULL);\n",
      () => "         kk_compile_msl_options(dev, aux[i], state, &shader->gs_aux[i],\n                                i == 0 ? &gs_options : opts, NULL, NULL);\n")
    .replace("      kk_compile_msl_options(dev, nir, state, &shader->gs_main, opts, NULL, NULL);\n",
      () => "      kk_compile_msl_options(dev, nir, state, &shader->gs_main, &gs_options, NULL, NULL);\n")
    .replace("   /* KK_WORKAROUND_19 */\n   bool apply_wa19 = false;\n",
      () => "   /* KK_WORKAROUND_19 */\n   const bool apply_wa19 = explicit_geometry &&\n      !(pdev->settings.disabled_workarounds & BITFIELD64_BIT(19));\n"));
}
