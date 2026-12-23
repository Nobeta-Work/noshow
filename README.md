<p align="center">
  <a href="https://nobeta.cn">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./frontend/public/webIconDark.png">
      <img src="./frontend/public/webIcon.png" width="72" height="72" alt="Noshow">
    </picture>
  </a>
</p>

<h1 align="center">Noshow</h1>

<p align="center">
  <strong>v0.7.2</strong> · <a href="https://nobeta.cn">在线体验</a> · <a href="#静态部署">静态部署</a> · <a href="#全栈部署">全栈部署</a> · <a href="./docs/SSO.md">SSO</a> · <a href="./LICENSE" title="MIT + NO CLAUDE License">MITNC-1.0</a>
</p>

Noshow 是一个用 Vue 3 构建的个人门户。你可以用它整理项目、文章和站外链接，也可以接入 Go 后端与 MySQL，在管理页维护导航、发布画廊作品。

<p align="center">
  <a href="./docs/images/tree-day.webp"><img src="./docs/images/tree-day.webp" width="49%" alt="落日下的彼岸树，岸边灯火映在水面"></a>
  <a href="./docs/images/tree-night.webp"><img src="./docs/images/tree-night.webp" width="49%" alt="月蚀下的彼岸树，银色枝条横贯夜空"></a>
</p>

<p align="center"><em>同一棵彼岸树的日景与夜景，由首页 Canvas 渲染器绘制。</em></p>

## 探索首页

- **彼岸树**　每次刷新都会长出一棵新树。从画廊或详情页返回时，树形保持不变。日月随访客当地时间在 06:00 和 18:00 交替。可用右上角的日月按钮临时切换，窄屏时在「⋯」菜单里操作。
- **星环导航**　图标常驻放大，悬停时底座旋转一圈，标题亮起。点击进入详情或直达目标。桌面每页 4 项，窄屏每页 2 项。可以用页码、方向键、滚轮或左右滑动翻页。
- **卡片导航**　点击树后的太阳或月亮，按星环顺序浏览所有导航。超过 8 项时，可按标题、副标题或描述搜索。
- **岸边灯火**　接入后端后，灯火随活跃访客增减。每个标签页使用随机标识，后端仅在单个实例的内存中统计最近 45 秒的活动，不写入数据库。

## 静态部署

只需要 `frontend/` 和 Node.js（`^20.19.0 || >=22.12.0`）。适合只发布导航和 Markdown 详情页的站点。

1. 打开 [guideProjects.ts](./frontend/src/config/guideProjects.ts)，将 `GUIDE_DATA_SOURCE` 改为 `'STATIC'`。
2. 在同一文件中编辑 `GUIDE_PROJECT_CONFIG`。下方示例提供一个项目详情页和一个直达链接。
3. 在仓库根目录执行以下命令，将生成的 `frontend/dist/` 部署到站点根目录。

```sh
cd frontend
npm ci
npm run build
```

本地预览可在安装依赖后运行 `npm run dev`。静态托管服务需要将未知的前端路由回退到 `index.html`，这样刷新 `/guide/:slug` 也能打开详情页。画廊、管理页和实时访客统计需要后端。

### 导航配置

```ts
export const GUIDE_PROJECT_CONFIG = [
  {
    slug: 'noshow',
    title: 'Noshow',
    subtitle: '个人门户',
    description: '在一棵彼岸树下，收藏项目、文章和图像。',
    logoUrl: '/webIconDark.png',
    mainUrl: 'https://nobeta.cn',
    mainLabel: '访问网站',
    subUrl: 'https://github.com/Nobeta-Work/noshow',
    subLabel: '查看源码',
    markdownContent: '## 关于本站\n\n首页的树由 Canvas 实时绘制。',
    status: 'PUBLISH',
    sortOrder: 10,
  },
  {
    slug: 'github',
    title: 'GitHub',
    description: '浏览我的开源项目',
    mainUrl: 'https://github.com/Nobeta-Work',
    status: 'REDIRECT',
    sortOrder: 20,
  },
] satisfies GuideProjectConfig[]
```

| 字段 | 说明 |
| --- | --- |
| `slug` | 唯一标识，长度 2–64，只含小写英文字母、数字和连字符 |
| `title`、`description`、`subtitle` | 标题和简介必填，副标题可选 |
| `logoUrl` | HTTP(S) 地址或站内绝对路径。留空或加载失败时使用内置图标 |
| `mainUrl`、`mainLabel` | 主链接及按钮文字。直达项目必须配置 `mainUrl` |
| `subUrl`、`subLabel` | 详情页的副链接及按钮文字 |
| `markdownContent` | 详情页的 Markdown 正文 |
| `status` | `PUBLISH` 打开详情页，`REDIRECT` 直接跳转，`DRAFT` 隐藏并停用公开详情路由 |
| `sortOrder` | 0–999999 之间的整数，越小越靠前 |

> 静态配置会随前端一起发布。即使状态为 `DRAFT`，也不要在配置中写入私密内容。

## 全栈部署

使用默认的 `'AUTO'` 模式。前端优先读取在线导航，接口不可用时回退到本地配置。如果服务端返回空列表或明确告知项目已下线，前端会保留这个结果。

### 安装与升级

| 场景 | 在部署新版后端前执行 |
| --- | --- |
| 首次部署 | 使用 [init.sql](./infra/mysql/init.sql) 创建数据库和全部表 |
| 从 0.7.0 或 0.7.1 升级 | 无需执行 SQL。先备份媒体目录，按 [Go 迁移说明](./backend/README.md#从-070-或-071-升级) 配置存储和环境变量，再依次更新后端和前端 |
| 从 0.6.0 升级 | 先备份数据库和媒体目录，再执行一次 [v0.7.0_update.sql](./infra/mysql/v0.7.0_update.sql) |

1. 按 [后端部署说明](./backend/README.md) 配置 MySQL、媒体目录和管理员。可用 Go 1.26 及以上版本构建单个可执行文件，或用 [Docker Compose](./infra/docker/docker-compose.backend.yml) 从源码构建镜像。
2. 保持 `GUIDE_DATA_SOURCE` 为 `'AUTO'`，按上面的构建命令生成并发布 `frontend/dist/`。仓库中的旧版 `frontend/dist.zip` 不包含 v0.7.2 的更新。
3. 同源部署时，将 `/api/`、`/i/`、`/f/`、`/oauth2/` 和 `/login/oauth2/` 原样代理到后端。其他前端路由回退到 `index.html`。本地开发时，Vite 默认代理到 `localhost:8081`。

### 管理与画廊

| 页面 | 可以做什么 |
| --- | --- |
| `/admin/guides` | 编辑导航、调整排序、发布详情页或设置直达链接 |
| `/admin/images` | 上传图片，点击图片打开弹窗，编辑作品名、标签和展出状态 |
| `/admin/files` | 上传文件、复制下载链接和删除文件 |
| `/gallery` | 按名称、原文件名或标签搜索，切换瀑布流和方格布局，放大查看或连续展映 |

在画廊打开一张作品，点击「复制链接」即可分享 `/gallery?image=123` 形式的地址。打开链接会直接进入大图，切换作品时地址同步更新。停止展出后，分享页将不再显示这张作品。**持有 `/i/` 直链的人仍可访问原图。**

升级后保留原有展出状态，新上传的图片默认隐藏。图片素材页会在当前浏览器记住「上传后直接展出」和「自动转 WebP」两项设置。前者对单张和批量上传均生效，从导航编辑器上传的图标仍默认隐藏。开启转换后，动态 GIF 会逐帧转为动态 WebP，浏览器不支持逐帧解码或转换失败时保留原 GIF。

图片素材和导航图标均支持上传独立 SVG。即使开启自动转 WebP，也会保留原始矢量文件。包含脚本、事件处理器、外部资源或不支持的元素时，后端会拒绝上传。

### 管理员登录

应用默认使用本地密码登录。[Docker 环境变量示例](./infra/docker/.env.example) 预设开启 SSO，使用本地密码时请设置 `NOSHOW_SSO_ENABLED=false`。

启用 [Para Auth SSO](./docs/SSO.md) 并绑定管理员后，进入管理页或检测到本站会话过期时，Noshow 会自动发起授权。若认证中心仍有有效会话且允许本次授权，浏览器会直接返回原管理页。公开页面无需登录。
