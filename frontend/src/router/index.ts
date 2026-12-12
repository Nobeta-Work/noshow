import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'
import { setupRouterGuards } from '@/router/guards'

const GuideList = () => import('@/views/admin/GuideList.vue')

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (to.name === 'home') return { top: 0 }
    if (to.name === 'gallery' && from.name === 'gallery') return false
    if (savedPosition) return savedPosition
    return to.path === from.path ? false : { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'home',
      component: Home,
      meta: {
        layout: 'public',
        fullBleed: true,
      },
    },
    {
      path: '/guide/:slug',
      name: 'guide-project',
      component: () => import('@/views/GuideProject.vue'),
      meta: {
        layout: 'public',
      },
    },
    {
      path: '/gallery',
      name: 'gallery',
      component: () => import('@/views/Gallery.vue'),
      meta: {
        layout: 'public',
      },
    },
    {
      path: '/admin',
      redirect: {
        name: 'admin-guides',
      },
    },
    {
      path: '/admin/login',
      name: 'admin-login',
      component: () => import('@/views/admin/AdminLogin.vue'),
      meta: {
        layout: 'admin',
        guestOnly: true,
      },
    },
    {
      path: '/admin/guides',
      name: 'admin-guides',
      component: GuideList,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/guides/new',
      name: 'admin-guide-create',
      component: GuideList,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/guides/:id/edit',
      name: 'admin-guide-edit',
      component: GuideList,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/files',
      name: 'admin-files',
      component: () => import('@/views/admin/FileManager.vue'),
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/images',
      name: 'admin-images',
      component: () => import('@/views/admin/ImageManager.vue'),
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
  ],
})

setupRouterGuards(router)

export default router
