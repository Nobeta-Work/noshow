# Noshow 0.7.0

[Noshow](https://nobeta.cn) 是基于 Vue 3、Spring Boot 和 MySQL 的个人门户。每次刷新都会随机生成一棵彼岸树，星环支持点击、方向键和滑动翻页。日月随访客本地时间切换，也可点击日月手动切换。

## 部署

1. 使用 Node.js `^20.19.0 || >=22.12.0`，在 `frontend` 目录执行 `npm ci` 和 `npm run build`。将 `dist/` 发布到站点根目录。开发时使用 `npm run dev`，Vite 默认代理到 `localhost:8081`。
2. 按 [后端部署说明](backend/README.md) 配置 Java 21、MySQL 和媒体存储。新安装使用 [全量脚本](infra/mysql/init.sql)，从 0.6.0 升级仅执行一次 [增量脚本](infra/mysql/v0.7.0_update.sql)。
3. 同源部署时，将 `/api/`、`/i/`、`/f/`、`/oauth2/`、`/login/oauth2/` 原样代理到后端。其余前端路由回退到 `index.html`，以支持直接打开详情页和管理页。

启用 [Para Auth SSO](docs/SSO.md) 后，进入管理页或检测到本站会话失效时会自动发起授权。认证中心仍有有效登录态且允许授权时，用户可直接回到目标管理页。公开页面无需登录。

## 导航与静态部署

默认 `AUTO` 模式优先读取在线导航。在 `/admin/guides` 中编辑导航，`sortOrder` 越小越靠前。后端不可用时回退到 [本地导航配置](frontend/src/config/guideProjects.ts)。后端正常返回空列表或导航已下线时，以在线结果为准。

| 状态 | 星环行为 |
| --- | --- |
| `PUBLISH` | 打开 `/guide/:slug`，展示图标、主副链接与 Markdown 正文 |
| `REDIRECT` | 直接打开 `mainUrl`，例如站内画廊 `/gallery` |
| `DRAFT` | 不在星环展示，公开详情页不可访问 |

只部署静态导航时，将 `GUIDE_DATA_SOURCE` 改为 `'STATIC'`，编辑 `GUIDE_PROJECT_CONFIG` 后重新构建前端。静态配置会随前端发布，草稿中也不要放入私密内容。画廊、管理功能和实时访客痕迹依赖后端。

## 画廊与访客

- 在 `/admin/images` 的图片信息弹窗中设置展示名、标签和展示状态。升级后旧图继续展示，新上传图片默认隐藏。**隐藏图片的 `/i/` 直链仍可访问**，公开画廊不会列出该图片及其独有的标签。
- `/gallery` 可按名称、原文件名或标签搜索，按标签筛选，按上传顺序或名称排序。
- 岸边灯火根据公开页面的活跃标签页数量变化。后端只在单个实例内存中保留最近 45 秒的随机访客标识，不写入数据库。
