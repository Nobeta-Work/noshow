<script setup lang="ts">
import { computed, ref } from 'vue'
import type { GuidePublicListItem } from '@/types/guide'

const props = defineProps<{ guide: GuidePublicListItem }>()
const failed = ref('')
const src = computed(() => {
  const url = props.guide.logoUrl
  return url && /^(https?:\/\/|\/(?!\/))/i.test(url) && !/[\s\\]/.test(url) && url !== failed.value ? url : ''
})
</script>

<template>
  <img v-if="src" :key="src" :src="src" alt="" draggable="false" referrerpolicy="no-referrer" @error="failed = src" />
  <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round"
       stroke-linejoin="round" aria-hidden="true">
    <g v-if="guide.slug === 'notes' || guide.slug === 'reading'"><path d="M12 7Q8.5 4 2.5 5v13Q8 17 12 20q4-3 9.5-2V6M12 7v13M6 9q1.7 0 3.5 1.4M6 12.5q1.7 0 3.5 1.4M15 13l5-10" /><path fill="currentColor" stroke="none" d="M16 1.8q.3 2.9 3.2 3.2q-2.9 .3 -3.2 3.2q-.3 -2.9 -3.2 -3.2q2.9 -.3 3.2 -3.2Z"/></g>
    <g v-else-if="guide.slug === 'projects'"><path d="M12 1.8 20.2 8 16 20.1 12 22 7.6 20 3.8 8ZM3.8 8 12 11.3 20.2 8M12 1.8v9.5M7.6 20 12 11.3 16 20.1"/><path stroke-width=".8" d="M3 17.6c-4-1.3 3.6-6.2 12.5-8.6s10.1.3 3.1 4.1"/><path fill="currentColor" stroke="none" d="M20.3 2.8q.3 2 2.3 2.3q-2 .3 -2.3 2.3q-.3 -2 -2.3 -2.3q2 -.3 2.3 -2.3Z"/></g>
    <g v-else-if="guide.slug === 'gallery'"><path d="M2 5h15.4M21.7 8v11.5H2V5M2.4 16.4l5.3-5.3 4.1 4.1 2.2-2.1 6.4 6.3M7.8 19l4.1-3.9"/><circle cx="13.4" cy="9.4" r="1.4"/><path fill="currentColor" stroke="none" d="M20 1q.3 3.3 3.6 3.6q-3.3 .3 -3.6 3.6q-.3 -3.3 -3.6 -3.6q3.3 -.3 3.6 -3.6Z"/></g>
    <g v-else-if="guide.slug === 'worlds'"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 13c7.5 1.3 13.6-1.8 17-4.4M16 4.5Q8.9 10.6 8 19.3M11.5 3.5C22 14 10 17.5 13.6 20.4"/><path stroke-width=".8" d="M4.5 9C-6 21 18.7 18.6 22 8"/><path fill="currentColor" stroke="none" d="M19.6 1.7q.3 3 3.3 3.3q-3 .3 -3.3 3.3q-.3 -3 -3.3 -3.3q3 -.3 3.3 -3.3Z"/></g>
    <g v-else-if="guide.slug === 'guide'"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></g>
    <g v-else-if="guide.slug === 'about'"><circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/></g>
    <g v-else-if="guide.slug === 'archive'"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></g>
    <g v-else-if="guide.slug === 'links'"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></g>
    <g v-else-if="guide.slug === 'lab'"><path d="m18 16 4-4-4-4"/><path d="m6 8-4 4 4 4"/><path d="m14.5 4-5 16"/></g>
    <g v-else-if="guide.slug === 'bbs'"><path d="M16 10a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 14.286V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/><path d="M20 9a2 2 0 0 1 2 2v10.286a.71.71 0 0 1-1.212.502l-2.202-2.202A2 2 0 0 0 17.172 19H10a2 2 0 0 1-2-2v-1"/></g>
    <g v-else-if="guide.slug === 'tools'"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/></g>
    <g v-else-if="guide.slug === 'downloads'"><path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/></g>
    <g v-else-if="guide.slug === 'changelog'"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/></g>
    <g v-else-if="guide.slug === 'sketches'"><path d="M13 21h8"/><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/></g>
    <g v-else-if="guide.slug === 'friends'"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/></g>
    <g v-else-if="guide.slug === 'contact'"><path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/></g>
    <g v-else-if="guide.slug === 'status'"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></g>
    <g v-else><path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/></g>
  </svg>
</template>
