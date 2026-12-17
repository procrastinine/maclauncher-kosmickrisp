// SPDX-License-Identifier: MIT
/** Guarded numeric loads can leave SSA destinations unassigned. */
export const id = 'alu-temporary-declarations';
export function apply({edit}) {
  edit('src/kosmickrisp/compiler/msl_private.h', s => s.replace(
    'bool msl_def_is_texture(struct nir_to_msl_ctx *ctx, nir_def *def);',
    'bool msl_def_is_sampler(struct nir_to_msl_ctx *ctx, nir_def *def);\n' +
    'bool msl_def_is_texture(struct nir_to_msl_ctx *ctx, nir_def *def);'));
  edit('src/kosmickrisp/compiler/msl_type_inference.c', s => s.replace(
    'bool\nmsl_def_is_texture(struct nir_to_msl_ctx *ctx, nir_def *def)\n{',
    'bool\nmsl_def_is_sampler(struct nir_to_msl_ctx *ctx, nir_def *def)\n{\n' +
    '   return get_type(ctx->types, def) == TYPE_SAMPLER;\n' +
    '}\n\n' +
    'bool\nmsl_def_is_texture(struct nir_to_msl_ctx *ctx, nir_def *def)\n{'));
  edit('src/kosmickrisp/compiler/nir_to_msl.c', s => s.replace(
    '            if (!type)\n               continue;\n' +
    '            P_IND(ctx, "%s t%u;\\n", type, def->index);',
    '            if (!type)\n               continue;\n' +
    '            if (msl_def_is_sampler(ctx, def)) {\n' +
    '               P_IND(ctx, "%s t%u;\\n", type, def->index);\n' +
    '            } else if (instr->type == nir_instr_type_alu) {\n' +
    '               /* instr_to_msl assigns every ALU destination in full. */\n' +
    '               P_IND(ctx, "%s t%u;\\n", type, def->index);\n' +
    '            } else {\n' +
    '               /* Guarded intrinsic and texture reads retain their zero. */\n' +
    '               P_IND(ctx, "%s t%u = %s(0);\\n", type, def->index, type);\n' +
    '            }'));
}
