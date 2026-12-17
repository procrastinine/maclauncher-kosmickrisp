// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0117 (https://github.com/fxgl/steamac).
// Original author: steamac. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Release compute precompiled NIR and serialized NIR slack
export const id = "release-compute-precompiled-nir-and-blob-slack";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/vulkan/runtime/vk_pipeline.c", source => source
    .replace("static struct vk_pipeline_precomp_shader *\nvk_pipeline_precomp_shader_create(",
      () => "/* The serializer grows geometrically. Do not keep its unused capacity in\n * every cached precompiled shader, at least 4 KiB for small shaders. */\nstatic void\nvk_pipeline_trim_nir_blob(struct blob *blob)\n{\n   if (blob->fixed_allocation || blob->out_of_memory || blob->allocated <= blob->size)\n      return;\n   void *data = realloc(blob->data, blob->size);\n   if (data != NULL) {\n      blob->data = data;\n      blob->allocated = blob->size;\n   }\n}\n\nstatic struct vk_pipeline_precomp_shader *\nvk_pipeline_precomp_shader_create(")
    .replace("      shader->embedded_samplers[i] = embedded_samplers[i];\n\n   shader->nir_blob = blob;\n",
      () => "      shader->embedded_samplers[i] = embedded_samplers[i];\n\n   vk_pipeline_trim_nir_blob(&blob);\n   shader->nir_blob = blob;\n")
    .replace("   blob_write_bytes(&shader->nir_blob, nir_data, nir_size);\n   if (shader->nir_blob.out_of_memory)\n      goto fail_cache_obj;\n",
      () => "   blob_write_bytes(&shader->nir_blob, nir_data, nir_size);\n   if (shader->nir_blob.out_of_memory)\n      goto fail_cache_obj;\n   vk_pipeline_trim_nir_blob(&shader->nir_blob);\n")
    .replace("   pipeline->stage = vk_pipeline_stage_clone(&stage);\n\n   const int64_t pipeline_end = vk_pipeline_feedback_time();\n",
      () => "   /* A compute pipeline never links again, and its binaries and dispatches\n    * use only stage.shader. The pipeline cache owns the precompiled NIR\n    * independently, so the pipeline keeps only the shader. */\n   pipeline->stage = stage;\n   pipeline->stage.precomp = NULL;\n   stage.shader = NULL;\n   stage.link_source = NULL;\n\n   const int64_t pipeline_end = vk_pipeline_feedback_time();\n"));
}
