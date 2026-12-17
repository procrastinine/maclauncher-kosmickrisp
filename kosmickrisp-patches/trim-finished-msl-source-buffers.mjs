// SPDX-License-Identifier: MIT
// Adapted from steamac patch 0108 (https://github.com/fxgl/steamac).
// Original author: thorinf. Copyright 2026 FX GAMES FZ LLC and patch authors.
// steamac is Apache-2.0; its changes to Mesa follow Mesa MIT, per NOTICE.
// See steamac-NOTICE.txt, steamac-LICENSE.txt and steamac-MIT.txt.
// Trim finished MSL source buffers
export const id = "trim-finished-msl-source-buffers";
export const sourceFiles = ['kosmickrisp-patches/steamac-licenses.mjs', 'kosmickrisp-patches/steamac-NOTICE.txt', 'kosmickrisp-patches/steamac-LICENSE.txt', 'kosmickrisp-patches/steamac-MIT.txt'];
export function apply({edit, edits}) {
  edit("src/kosmickrisp/compiler/nir_to_msl.c", source => source
    .replace("   } else {\n      ret = ctx.text->buf;\n      ralloc_steal(options->mem_ctx, ctx.text->buf);\n   }\n",
      () => "   } else {\n      ret = ctx.text->buf;\n      /* The finished source can outlive compilation in a pipeline cache.\n       * Release the capacity left by geometric growth; keep the original\n       * buffer if shrinking fails. */\n      size_t text_size = (size_t)ctx.text->length + 1;\n      if (text_size < ctx.text->capacity) {\n         char *trimmed = reralloc_size(ctx.text, ret, text_size);\n         if (trimmed != NULL)\n            ret = trimmed;\n      }\n      ralloc_steal(options->mem_ctx, ret);\n   }\n"));
}
