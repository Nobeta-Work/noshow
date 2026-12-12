// Run from frontend after npm ci with node --test tests/integration/admin-return.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import test from 'node:test'
import { setImmediate as settle } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const vue = require('vue')
const { createRenderer, h, compile } = vue
const routerAPI = require('vue-router')
const { createRouter, createMemoryHistory, RouterView } = routerAPI
const { parse } = require('vue/compiler-sfc')
const ts = require('typescript')
const source = path => readFileSync(new URL('../../src/' + path, import.meta.url), 'utf8')
const component = path => parse(source(path)).descriptor

// Run the project's guards and login script with only API and store dependencies replaced.
function run(script, mocks = {}, window = {}) {
  const { outputText } = ts.transpileModule(script, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  const exports = {}
  const libs = { vue, 'vue-router': routerAPI, '@/types/api': { ApiError: class extends Error {} }, ...mocks }
  new Function('exports', 'require', 'window', outputText)(exports, id => libs[id] ?? require(id), window)
  return exports
}

function routes(login = {}, gallery = {}) {
  return createRouter({ history: createMemoryHistory(), routes: [
    { path: '/', name: 'home', component: {} },
    { path: '/gallery', name: 'gallery', component: gallery },
    { path: '/admin', redirect: { name: 'admin-guides' } },
    { path: '/admin/guides', name: 'admin-guides', component: {}, meta: { requiresAuth: true } },
    { path: '/admin/login', name: 'admin-login', component: login },
  ] })
}

for (const destination of ['/', '/gallery']) {
  test('a late admin probe cannot redirect a newer click on ' + destination, async () => {
    const router = routes()
    let finish
    const fetchMe = () => new Promise(resolve => { finish = resolve })
    run(source('router/guards.ts'), {
      '@/api/http': { setAdminAuthFailureHandler() {} },
      '@/stores/pinia': {},
      '@/stores/auth': { useAuthStore: () => ({ fetchMe }) },
    }).setupRouterGuards(router)
    await router.push('/')
    const admin = router.push('/admin')
    await settle()
    await router.push(destination)
    finish(null)
    await admin
    assert.equal(router.currentRoute.value.fullPath, destination)
  })
}

// A minimal host keeps detached elements unreachable, just like document.querySelector.
function host() {
  const node = type => ({ type, children: [], parent: null })
  const root = node('root')
  const find = (type, el = root) => el.type === type ? el : el.children.map(child => find(type, child)).find(Boolean)
  function remove(el) {
    if (el.parent) el.parent.children.splice(el.parent.children.indexOf(el), 1)
    el.parent = null
  }
  const renderer = createRenderer({
    createElement: node, createText: node, createComment: node,
    patchProp() {}, setElementText() {}, setText() {}, remove,
    insert(el, parent, anchor) {
      remove(el)
      parent.children.splice(anchor ? parent.children.indexOf(anchor) : parent.children.length, 0, el)
      el.parent = parent
    },
    parentNode: el => el.parent,
    nextSibling: el => el.parent?.children[el.parent.children.indexOf(el) + 1],
    querySelector: selector => selector === '#portal-tools' ? find('tools') : null,
  })
  return { ...renderer, root, find }
}

test('gallery tools mount with the public layout after admin and unmount on home', () => {
  const { render, root, find } = host()
  assert.match(source('components/PortalHeader.vue'), /id="portal-tools"/)
  function view(path, tag) {
    const [opening] = component(path).template.content.match(/<Teleport\b[^>]*to="#portal-tools"[^>]*>/)
    return { render: compile(opening + '<' + tag + ' /></Teleport><section />') }
  }
  const Gallery = view('views/Gallery.vue', 'button')
  const Home = view('views/Home.vue', 'a')
  const Public = { render() { return h('div', [h('tools'), h('main', this.$slots.default())]) } }
  render(h('admin'), root)
  render(h(Public, null, { default: () => h(Gallery) }), root)
  assert.equal(find('button')?.parent, find('tools'))
  render(h(Public, null, { default: () => h(Home) }), root)
  assert.equal(find('a')?.parent, find('tools'))
  assert.ok(!find('button'))
})

test('SSO cannot take over while the newly selected gallery is still loading', async () => {
  let configure, loadGallery
  const redirects = []
  const Login = { setup() {
    run(component('views/admin/AdminLogin.vue').scriptSetup.content, {
      '@/stores/auth': { useAuthStore: () => ({ fetchMe: async () => null }) },
      '@/api/auth': { getAuthConfig: () => new Promise(resolve => { configure = resolve }) },
      '@/api/http': { buildUrl: url => url },
      '@/router/adminLogin': run(source('router/adminLogin.ts')),
    }, { location: { replace: url => redirects.push(url) } })
    return () => h('login')
  } }
  const router = routes(Login, () => new Promise(resolve => { loadGallery = resolve }))
  const { createApp, root } = host()
  await router.push('/admin/login')
  const app = createApp(RouterView).use(router)
  app.mount(root)
  const next = router.push('/gallery')
  await settle()
  assert.equal(router.currentRoute.value.name, 'admin-login')
  configure({ ssoEnabled: true, loginUrl: '/oauth2/authorization/para' })
  await settle()
  loadGallery({ render: () => h('wall') })
  await next
  assert.equal(router.currentRoute.value.name, 'gallery')
  app.unmount()
  assert.deepEqual(redirects, [])
})

test('late 401 from admin cannot trap users during loading of the public gallery', async () => {
  let onFailure, loadGallery
  const router = routes({}, () => new Promise(resolve => { loadGallery = resolve }))
  let admin = { id: 1 }
  run(source('router/guards.ts'), {
    '@/api/http': { setAdminAuthFailureHandler(handler) { onFailure = handler } },
    '@/stores/pinia': {},
    '@/stores/auth': { useAuthStore: () => ({ isAuthenticated: true, fetchMe: async () => admin }) },
  }).setupRouterGuards(router)
  await router.push('/admin')
  const next = router.push('/gallery')
  await settle()
  assert.equal(router.currentRoute.value.name, 'admin-guides')
  admin = null
  await onFailure()
  loadGallery({})
  await next
  assert.equal(router.currentRoute.value.name, 'gallery')
})
