// SPDX-License-Identifier: MIT
// Keep geometry mesh varyings within the Metal mesh limit.
export const id = "keep-geometry-mesh-varyings-within-the-metal-mesh-limit";
export function apply({edit}) {
  edit("src/kosmickrisp/vulkan/kk_gs_mesh_nir.h", source => source
    .replace("   return l->vertices <= 256 && l->primitives <= 512 && bytes <= 16384 &&\n          l->payload_bytes <= 16384 && l->invocations <= KK_MESH_NATIVE_GROUPS;\n",
      () => "   /* Metal rejects a mesh render pipeline whose outputs exceed 124 unique\n    * scalars, position included, although the vertex path passes the 128\n    * components the device reports. A larger interface stays with the compute\n    * geometry producer. */\n   unsigned mesh_scalars = 0;\n   u_foreach_bit64(slot, l->outputs)\n      mesh_scalars += l->components[slot];\n   return mesh_scalars <= 124 && l->vertices <= 256 &&\n          l->primitives <= 512 && bytes <= 16384 &&\n          l->payload_bytes <= 16384 && l->invocations <= KK_MESH_NATIVE_GROUPS;\n"));
}
