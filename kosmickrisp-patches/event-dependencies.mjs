// SPDX-License-Identifier: MIT
import fs from 'node:fs';

export const id = 'event-dependencies';
export const sourceFiles = ['kosmickrisp-patches/kosmickrisp-event-dependencies.h'];
export function apply({edit, edits}) {
  edit('src/kosmickrisp/vulkan/kk_event.c', (source, replace) =>
    replace(`   VK_FROM_HANDLE(kk_cmd_buffer, cmd, commandBuffer);
   struct kk_device *dev = kk_cmd_buffer_device(cmd);
   enum mtl_stages before_stages = 0u;

   for (uint i = 0u; i < eventCount; i++) {
      if (!(pDependencyInfos[i].dependencyFlags &
            VK_DEPENDENCY_ASYMMETRIC_EVENT_BIT_KHR))
         continue;

      enum mtl_stages before_stages_event = 0u;
      vk_dependency_info_to_mtl(&pDependencyInfos[i], NULL,
                                &before_stages_event,
                                dev->vk.enabled_features.conditionalRendering);
      before_stages |= before_stages_event;
   }

   if (before_stages != 0u)
      kk_cmd_barrier(cmd, MTL_STAGE_DISPATCH, before_stages);
}`,
      // The event write follows its source scope (kk_CmdSetEvent2). The wait applies every dependency, symmetric or
      // asymmetric, through the shared pipeline-barrier path, which also serves waits inside a render pass.
      '   kk_event_wait_dependencies(commandBuffer, eventCount, pDependencyInfos);\n}')
      .replace('#include "kk_entrypoints.h"', '#include "kk_entrypoints.h"\n#include "kk_event_dependencies.h"'));
  edits.set('src/kosmickrisp/vulkan/kk_event_dependencies.h',
    fs.readFileSync(new URL('./kosmickrisp-event-dependencies.h', import.meta.url), 'utf8'));
}
