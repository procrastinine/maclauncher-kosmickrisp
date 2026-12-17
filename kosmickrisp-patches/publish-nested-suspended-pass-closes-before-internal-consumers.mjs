// SPDX-License-Identifier: MIT
// Publish nested suspended-pass closes before internal consumers
export const id = "publish-nested-suspended-pass-closes-before-internal-consumers";
export function apply({edit, edits}) {
  edit("src/kosmickrisp/vulkan/kk_cmd_buffer.c", source => source
    .replace("cs_end_internal(struct kk_cmd_buffer *cmd, bool ordered)\n{\n   assert(cmd);\n   kk_whole_pass_flush_suspended(cmd);\n",
      () => "cs_end_internal(struct kk_cmd_buffer *cmd, bool ordered)\n{\n   assert(cmd);\n   const bool publish_suspended = ordered && cmd->whole_pass.suspended;\n   kk_whole_pass_flush_suspended(cmd);\n   if (publish_suspended) {\n      /* The saved EndRendering backend can recursively close the render pass\n       * and its meta resolves before this ordered close resumes. Those closed\n       * encoders can only publish through a later consumer now. */\n      cmd->barrier.pending.after = MTL_STAGE_ALL;\n      cmd->barrier.pending.before = MTL_STAGE_ALL;\n   }\n")
    );
}
