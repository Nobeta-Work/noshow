<script setup lang="ts">
import { version } from '../../package.json'
</script>

<template>
  <footer class="filing-footer">
    <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener noreferrer">闽ICP备2025117098号</a>
    <span aria-hidden="true"></span>
    <a href="https://github.com/Nobeta-Work/noshow" title="Noshow 源码" target="_blank" rel="noopener noreferrer">
      v{{ version }}
    </a>
  </footer>
</template>

<style scoped>
.filing-footer {
  position: fixed;
  z-index: 8;
  right: max(1.8vw, 14px, env(safe-area-inset-right));
  bottom: max(10px, env(safe-area-inset-bottom));
  display: flex;
  align-items: center;
  gap: 10px;
  color: #c6d1e4;
  font: 12px/1.4 var(--font-sans);
  font-variant-numeric: tabular-nums;
  letter-spacing: .055em;
  text-shadow: 0 1px 3px #020816, 0 0 8px #020816;
  pointer-events: none;
}
.filing-footer span { width: 4px; height: 4px; transform: rotate(45deg); background: #d6bf8d }
.filing-footer a { padding: 3px 0; pointer-events: auto }
.filing-footer a:hover, .filing-footer a:focus-visible { color: var(--gold) }
@media (max-width: 680px), (max-height: 700px) {
  .filing-footer { font-size: 10px; bottom: max(5px, env(safe-area-inset-bottom)); right: 12px; gap: 7px }
}
</style>
