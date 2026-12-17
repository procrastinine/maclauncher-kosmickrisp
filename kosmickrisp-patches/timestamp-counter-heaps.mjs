// SPDX-License-Identifier: MIT
import fs from 'node:fs';

/** Back large Vulkan timestamp pools with dynamically accepted Metal chunks. */
export const id = 'timestamp-counter-heaps';
export const sourceFiles = ['kosmickrisp-patches/kosmickrisp-timestamp-heaps.h'];

export function apply({edit, edits}) {
  edit('src/kosmickrisp/vulkan/kk_device.h', s => s.replace(
    '   struct kk_query_table occlusion_queries;',
    `   struct kk_query_table occlusion_queries;

   /* Accepted native timestamp heap capacity, published after negotiation. */
   uint32_t timestamp_heap_capacity;`));

  edit('src/kosmickrisp/vulkan/kk_query_pool.h', s => s.replace(
    '   mtl_counter_heap *heap;',
    `   mtl_counter_heap *heap;
   mtl_counter_heap **extra_heaps;
   uint32_t heap_capacity;
   uint32_t extra_count;`));

  edit('src/kosmickrisp/vulkan/kk_cmd_buffer.h', s => s.replace(
    `struct kk_ts_stage_entry {
   mtl_counter_heap *heap;`,
    `struct kk_ts_stage_entry {
   const struct kk_query_pool *pool;
   mtl_counter_heap *heap;`));

  edit('src/kosmickrisp/bridge/mtl_device.h', s => s.replace(
    `mtl_counter_heap *mtl_new_timestamp_counter_heap(mtl_device *dev,
                                                 uint32_t count);`,
    `mtl_counter_heap *mtl_new_timestamp_counter_heap(mtl_device *dev,
                                                 uint32_t count);
uint32_t mtl_timestamp_counter_heap_count(mtl_counter_heap *heap);`));

  edit('src/kosmickrisp/bridge/mtl_device.m', s => s.replace(
    '/* Resource queries */',
    `uint32_t
mtl_timestamp_counter_heap_count(mtl_counter_heap *heap)
{
   @autoreleasepool {
      return (uint32_t)[(id<MTL4CounterHeap>)heap count];
   }
}

/* Resource queries */`));

  edit('src/kosmickrisp/bridge/stubs/mtl_device.c', s => s.replace(
    '/* Resource queries */',
    `uint32_t
mtl_timestamp_counter_heap_count(mtl_counter_heap *heap)
{
   return 0u;
}

/* Resource queries */`));

  edit('src/kosmickrisp/vulkan/kk_query_pool.c', s => s
    .replace('VKAPI_ATTR VkResult VKAPI_CALL\nkk_CreateQueryPool',
      '#include "kk_timestamp_heaps.h"\n\nVKAPI_ATTR VkResult VKAPI_CALL\nkk_CreateQueryPool')
    /* Timestamp heaps are allocated whether or not a capture is configured:
     * preserve-timestamp-queries-when-gpu-capture-is-requested ends a capture
     * when a heap is created, so queries keep real counter values. */
    .replace(
      `   struct kk_physical_device *pdev = kk_device_physical(dev);
   struct kk_query_pool *pool;`,
      `   struct kk_query_pool *pool;`)
    .replace(
      `      if (!pdev->settings.gpu_capture_enabled) {
         /* Timestamps are sampled into a Metal counter heap (one entry per query)
          * and resolved into \`bo\` after the GPU writes them. */
         pool->ts.heap = mtl_new_timestamp_counter_heap(dev->mtl_handle,
                                                        pool->vk.query_count);
         if (pool->ts.heap == NULL) {
            kk_DestroyQueryPool(device, kk_query_pool_to_handle(pool),
                                pAllocator);
            return vk_error(dev, VK_ERROR_OUT_OF_DEVICE_MEMORY);
         }
      } else {
         mesa_logw(
            "Using stub query pool because Metal GPU captures don't support counter pools\\n");
      }`,
      `      /* Timestamps are sampled into a Metal counter heap (one entry per query)
       * and resolved into \`bo\` after the GPU writes them. */
      result = kk_timestamp_alloc_heaps(dev, pool, pAllocator);
      if (result != VK_SUCCESS) {
         kk_DestroyQueryPool(device, kk_query_pool_to_handle(pool), pAllocator);
         return vk_error(dev, result);
      }`)
    .replace(
      `   struct kk_device *dev = kk_cmd_buffer_device(cmd);
   struct kk_physical_device *pdev = kk_device_physical(dev);
   assert(kk_pool_is_ts(pool));

   if (pdev->settings.gpu_capture_enabled) {
      /* There is no counter heap because we are capturing. */
      libkk_write_u32(cmd, kk_grid_1d(1), true,
                      kk_query_report_addr(dev, pool, query),
                      0u);

      return;
   }

   assert(pool->ts.heap);
   uint32_t count`,
      `   struct kk_device *dev = kk_cmd_buffer_device(cmd);
   assert(kk_pool_is_ts(pool) && pool->ts.heap);

   uint32_t count`)
    .replace(
      `      if (pool->ts.heap)
         mtl_release(pool->ts.heap);`,
      `      if (pool->ts.heap)
         mtl_release(pool->ts.heap);
      if (pool->ts.extra_heaps) {
         for (uint32_t i = 0; i < pool->ts.extra_count; ++i) {
            if (pool->ts.extra_heaps[i])
               mtl_release(pool->ts.extra_heaps[i]);
         }
         vk_free2(&dev->vk.alloc, pAllocator, pool->ts.extra_heaps);
      }`)
    .replace('   uint32_t heap_index = query;',
      `   uint32_t heap_index;
   mtl_counter_heap *heap = kk_timestamp_query_heap(pool, query, &heap_index);`)
    .replace('         if (entry->stage == mtl_stage && entry->heap == pool->ts.heap) {',
      '         if (entry->stage == mtl_stage && entry->pool == pool) {')
    .replace('            heap_index = entry->index;',
      `            heap = entry->heap;
            heap_index = entry->index;`)
    .replace(
      `         struct kk_ts_stage_entry entry = {.heap = pool->ts.heap,
                                           .stage = mtl_stage,
                                           .index = query};`,
      `         struct kk_ts_stage_entry entry = {.pool = pool,
                                           .heap = heap,
                                           .stage = mtl_stage,
                                           .index = heap_index};`)
    .replace(
      `         mtl_render_write_timestamp(cmd->metal.render, mtl_stage, pool->ts.heap,
                                    query);`,
      `         mtl_render_write_timestamp(cmd->metal.render, mtl_stage, heap,
                                    heap_index);`)
    .replace('      mtl_compute_write_timestamp(cmd->metal.compute, pool->ts.heap, query);',
      '      mtl_compute_write_timestamp(cmd->metal.compute, heap, heap_index);')
    .replace('         .heap = pool->ts.heap,', '         .heap = heap,'));

  edits.set('src/kosmickrisp/vulkan/kk_timestamp_heaps.h',
    fs.readFileSync(new URL('./kosmickrisp-timestamp-heaps.h', import.meta.url), 'utf8'));
}
