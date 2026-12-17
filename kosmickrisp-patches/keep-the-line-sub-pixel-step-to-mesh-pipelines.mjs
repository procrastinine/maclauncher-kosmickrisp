// SPDX-License-Identifier: MIT
// Keep the line sub-pixel step to mesh pipelines.
export const id = "keep-the-line-sub-pixel-step-to-mesh-pipelines";
export function apply({edit}) {
  edit("docs/drivers/kosmickrisp/features.rst", source => source
    .replace("       the default mode are drawn 1/256 pixel lower, so an endpoint on a pixel\n       row boundary belongs to the row below it. Wide, smooth and stippled\n",
      () => "       the default mode from a mesh pipeline are drawn 1/256 pixel lower, so\n       an endpoint on a pixel row boundary belongs to the row below it. Wide,\n       smooth and stippled\n"));
  edit("src/kosmickrisp/vulkan/kk_cmd_draw.c", source => source
    .replace(" * deviation. On the sub-pixel grid no other position changes rows.\n */\n",
      () => " * deviation. On the sub-pixel grid no other position changes rows.\n *\n * The step applies to mesh pipelines only. A line from the vertex pipeline\n * that lies on a row boundary keeps Metal's row above it, which is the row the\n * Vulkan reference rasterizer chooses for a horizontal line; with the step it\n * moved to the row below and its depth no longer matched.\n */\n")
    .replace("        IS_DIRTY(RS_DEPTH_CLAMP_ENABLE) || IS_DIRTY(RS_DEPTH_CLIP_ENABLE) ||\n        IS_DIRTY(RS_LINE_MODE)))\n      kk_flush_vp_state(cmd, dyn->rs.line.mode == VK_LINE_RASTERIZATION_MODE_DEFAULT &&\n                             u_reduced_prim(kk_rast_prim(cmd)) == MESA_PRIM_LINES);\n",
      () => "        IS_DIRTY(RS_DEPTH_CLAMP_ENABLE) || IS_DIRTY(RS_DEPTH_CLIP_ENABLE) ||\n        IS_DIRTY(RS_LINE_MODE) || IS_SHADER_DIRTY(VERTEX) ||\n        IS_SHADER_DIRTY(MESH)))\n      kk_flush_vp_state(cmd, dyn->rs.line.mode == VK_LINE_RASTERIZATION_MODE_DEFAULT &&\n                             gfx->shader &&\n                             gfx->shader->info.stage == MESA_SHADER_MESH &&\n                             u_reduced_prim(kk_rast_prim(cmd)) == MESA_PRIM_LINES);\n"));
}
