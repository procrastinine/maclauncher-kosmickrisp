// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0104 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Split native command buffers every 4096 encoders
export const id = "split-native-command-buffers-every-4096-encoders";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_cmd_buffer.h", source => source
    .replace("   /* Timestamp destinations recorded in the current native command buffer. */\n   uint32_t ts_writes;\n",
      () => "   /* Timestamp destinations recorded in the current native command buffer. */\n   uint32_t ts_writes;\n   /* Render and compute encoders created in the current native command buffer. */\n   uint32_t encoders_in_part;\n"));
  edit("src/kosmickrisp/vulkan/kk_cmd_buffer.c", source => source
    .replace("   cmd->ts_compute_sampled = false;\n   cmd->ts_writes = 0;\n",
      () => "   cmd->ts_compute_sampled = false;\n   cmd->ts_writes = 0;\n   cmd->encoders_in_part = 0;\n")
    .replaceAll("   cmd->ts_writes = 0;\n   cmd->mesh_batches_in_part = cmd->mesh_draws_in_part = 0;\n   mtl_begin_command_buffer(next, allocator);\n",
      () => "   cmd->ts_writes = 0;\n   cmd->encoders_in_part = 0;\n   cmd->mesh_batches_in_part = cmd->mesh_draws_in_part = 0;\n   mtl_begin_command_buffer(next, allocator);\n")
    .replace("void\ncs_start_render(struct kk_cmd_buffer *cmd)\n{\n",
      () => "/* Metal 4 fails a command buffer with too many encoders at commit, and none\n * of it runs: about 30,000 render passes on an M4 Pro with ~2 GiB of command\n * storage, 38,912 clear-only passes on an M1 Max, so the limit is not a byte\n * budget. Before a new render or compute encoder, a part holding 4096\n * encoders continues in the next ordered native part (the timestamp and Mesh\n * split), which costs one native command buffer per 4096 encoders. */\n#define KK_ENCODERS_PER_PART 4096u\n\nstatic bool\nkk_cmd_split_full_part(struct kk_cmd_buffer *cmd)\n{\n   return cmd->metal.cmd_buf != NULL &&\n          cmd->encoders_in_part >= KK_ENCODERS_PER_PART &&\n          kk_mesh_split_command_buffer(cmd);\n}\n\nvoid\ncs_start_render(struct kk_cmd_buffer *cmd)\n{\n")
    .replace("   /* Ensure no other active encoder, aka compute */\n   cs_end(cmd);\n   cmd->writable_msaa_draw_writes = 0;\n",
      () => "   /* Ensure no other active encoder, aka compute */\n   cs_end(cmd);\n   /* The split restarts the rendering; this call is that restart. */\n   if (kk_cmd_split_full_part(cmd))\n      state->need_to_start_render_pass = false;\n   cmd->writable_msaa_draw_writes = 0;\n")
    .replace("      cmd->metal.render = mtl_new_render_command_encoder_with_descriptor(\n         cmd->metal.cmd_buf, state->render_pass_descriptor);\n   }\n",
      () => "      cmd->metal.render = mtl_new_render_command_encoder_with_descriptor(\n         cmd->metal.cmd_buf, state->render_pass_descriptor);\n   }\n   cmd->encoders_in_part++;\n")
    .replace("   if (cmd->metal.compute == NULL) {\n      cmd->state.cs.bound_pipeline = NULL;\n",
      () => "   if (cmd->metal.compute == NULL) {\n      kk_cmd_split_full_part(cmd);\n      cmd->state.cs.bound_pipeline = NULL;\n")
    .replace("         cmd->metal.compute = mtl_new_compute_command_encoder(cmd->metal.cmd_buf);\n      }\n",
      () => "         cmd->metal.compute = mtl_new_compute_command_encoder(cmd->metal.cmd_buf);\n      }\n      cmd->encoders_in_part++;\n"));
}
