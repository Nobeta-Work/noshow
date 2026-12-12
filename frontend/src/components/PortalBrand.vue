<template>
  <RouterLink class="brand" to="/" aria-label="Nobeta 首页">
    <img src="/webIconDark.png" width="36" height="36" alt="" />
    <span>Nobeta</span>
  </RouterLink>
</template>

<style scoped>
.brand {
  display: inline-flex;
  align-items: center;
  gap: clamp(7px, .85vw, 14px);
  font: italic bold clamp(26px, 2.5vw, 38px)/1 "Times New Roman", Times, serif;
  letter-spacing: -.04em;
  color: #f5f5f6;
  text-decoration: none;
}
.brand img { width: 1em; height: 1em; object-fit: contain }
@media (max-width: 680px) { .brand { font-size: 22px } }
@media (max-width: 470px) { .brand span { display: none } .brand img { width: 28px; height: 28px } }
</style>
