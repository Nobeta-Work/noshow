import { createRouter, createWebHistory } from 'vue-router'
import Home from '@/views/Home.vue'
import GuideProject from '@/views/GuideProject.vue'
import Gallery from '@/views/Gallery.vue'
import AdminLogin from '@/views/admin/AdminLogin.vue'
import GuideList from '@/views/admin/GuideList.vue'
import GuideCreate from '@/views/admin/GuideCreate.vue'
import GuideEdit from '@/views/admin/GuideEdit.vue'
import FileManager from '@/views/admin/FileManager.vue'
import ImageManager from '@/views/admin/ImageManager.vue'
import { setupRouterGuards } from '@/router/guards'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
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
      component: GuideProject,
      meta: {
        layout: 'public',
      },
    },
    {
      path: '/gallery',
      name: 'gallery',
      component: Gallery,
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
      component: AdminLogin,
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
      component: GuideCreate,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/guides/:id/edit',
      name: 'admin-guide-edit',
      component: GuideEdit,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/files',
      name: 'admin-files',
      component: FileManager,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
    {
      path: '/admin/images',
      name: 'admin-images',
      component: ImageManager,
      meta: {
        layout: 'admin',
        requiresAuth: true,
      },
    },
  ],
})

setupRouterGuards(router)

export default router
