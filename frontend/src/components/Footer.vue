<template>
  <footer class="filing-footer">
    <p><a
      href="https://github.com/Nobeta-Work/noshow"
      class="filing-link"
    >
      Version: 0.6.0
    </a></p>
    <p><a
      href="https://beian.miit.gov.cn/"
      target="_blank"
      rel="noopener noreferrer"
      class="filing-link"
    >
      闽ICP备2025117098号
    </a></p>
  </footer>
</template>

<style scoped>
.filing-footer {
  position: fixed;
  z-index: 30;
  right: clamp(.75rem, 1.8vw, .75rem);
  bottom: max(.7rem, env(safe-area-inset-bottom));
  pointer-events: none;
  text-align: right;
}

.filing-link {
  display: block;
  color: var(--portal-accent);
  font-size: .8rem;
  line-height: 1.4;
  letter-spacing: .08em;
  text-decoration: none;
  opacity: 1;
  pointer-events: auto;
  transition: color 220ms ease, opacity 220ms ease;
}

.filing-link:hover,
.filing-link:focus-visible {
  color: var(--portal-accent);
  opacity: 1;
  outline: none;
  text-decoration: underline;
}

.filing-link:focus-visible {
  text-decoration: underline;
  text-underline-offset: .2rem;
}

@media (max-width: 680px) {
  .filing-footer {
    right: .65rem;
    bottom: max(.5rem, env(safe-area-inset-bottom));
  }

  .filing-link {
    font-size: .56rem;
    letter-spacing: .04em;
  }
}

@media (prefers-reduced-motion: reduce) {
  .filing-link {
    transition: none;
  }
}
</style>
