# Noshow

Noshow 是一个个人门户网站项目：用一个可维护的入口集中展示作品、实验、随笔、画廊与外部链接。


当前仓库已经包含：

- 一个 Vue 3 + Vite 个人门户前端
- 一个 Spring Boot + MyBatis 后端服务
- GUIDE 内容的公开展示能力
- 管理员后台登录与 GUIDE 创建/编辑能力
- 面向开源仓库的示例配置文件体系

---

## 1. 这是什么项目

你可以把 Nobeta Portal 理解为：

1. Nobeta 的个人主页与作品入口
2. 一个可持续扩展的 GUIDE 内容站
3. 一个自用的画廊与轻量后台

它适合用来做：

- 个人作品与项目索引
- 实验记录、笔记和外部链接入口
- 自用画廊
- 可由管理后台维护的 GUIDE 内容

---

## 2. 当前能力

### 公开站点

- 黑色海图式个人门户首页
- GUIDE 卡片按视口尺寸自动分页，桌面端默认每页 6 项
- 滚轮、`D`、右方向键、下方向键和右键切换下一页
- 小船位置与旗帜页码跟随分页状态
- GUIDE 详情页展示
- 个人画廊展示

### 管理后台

- 管理员登录
- GUIDE 列表查看
- GUIDE 新建
- GUIDE 编辑

### 后端能力

- Session Cookie 登录鉴权
- GUIDE 公开接口
- GUIDE 后台管理接口
- 首次启动自动初始化管理员

---

## 3. 技术栈

### 前端

- Vue 3
- TypeScript
- Vite
- Pinia
- Vue Router
- Tailwind CSS 4

### 后端

- Java 21
- Spring Boot 3
- Spring Security
- MyBatis
- MySQL 8

---

## 4. 仓库结构

```text
Noshow/
  frontend/                  # Nobeta Portal 前端
  backend/                   # 内容与管理接口
  docs/                      # 当前版本文档（默认不纳入 Git 提交）
```

更细一点：

```text
frontend/
  src/
    api/                     # 前端 API 封装
    components/              # 前端组件
    layouts/                 # 公共 / 管理后台布局
    router/                  # 前端路由
    stores/                  # Pinia 状态管理
    types/                   # 前端类型定义
    views/                   # 页面

backend/
  sql/                       # 数据库初始化脚本
  src/main/java/             # 后端源码
  src/main/resources/        # mapper 与配置模板
```

---

## 5. 环境要求

建议本地环境：

- Node.js `20.19+` 或 `22.12+`
- npm `11+`
- Java `21`
- Maven `3.9+`
- MySQL `8.x`

---

## 6. 配置理念

这个仓库是按“开源项目可直接拉取”的思路设计的。

所以现在的配置策略是：

1. 仓库中提交 `.example` 配置文件
2. 实际可运行配置文件保留在本地，不提交
3. 拉取者复制示例文件后即可开始配置自己的环境

这意味着：

- `*.example` 文件是公开模板
- 真正的 `.env.*`、`application-*.yml` 会被 `.gitignore` 忽略

---

## 7. 快速开始

### 第一步：克隆仓库

```powershell
git clone <your-repo-url>
cd Noshow
```

### 第二步：准备前端配置

复制示例配置：

```powershell
Copy-Item .\frontend\.env.development.example .\frontend\.env.development
Copy-Item .\frontend\.env.production.example .\frontend\.env.production
```

默认前端开发环境使用同源 `/api`，一般不需要额外修改。

### 第三步：准备后端配置

复制示例配置：

```powershell
Copy-Item .\backend\src\main\resources\application-dev.example.yml .\backend\src\main\resources\application-dev.yml
Copy-Item .\backend\src\main\resources\application-prod.example.yml .\backend\src\main\resources\application-prod.yml
```

### 第四步：初始化数据库

先执行数据库结构脚本：

```powershell
mysql -h localhost -P 3306 -u root -p < .\backend\sql\01_schema.sql
```

说明：

- 当前推荐至少执行 `01_schema.sql`
- 管理员可由后端首次启动自动初始化
- `02_seed_admin.sql` 可以视作手动备用方案

### 第五步：启动后端

```powershell
cd .\backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

默认开发地址：

- [http://localhost:8081](http://localhost:8081)

### 第六步：启动前端

```powershell
cd .\frontend
npm install
npm run dev
```

默认开发地址：

- [http://localhost:5173](http://localhost:5173)

---

## 8. 首次管理员初始化

后端启动时，如果数据库中没有任何管理员账号，并且配置中开启了初始化选项：

```yaml
app:
  init-admin:
    enabled: true
```

系统会自动：

1. 读取配置文件中的管理员信息
2. 使用 `BCrypt` 加密密码
3. 自动向数据库写入首个管理员账号

**也就是说，拉取者不必自己写插入 SQL 才能开始登录后台。**

### 需要特别注意

请不要把生产环境真正使用的管理员密码提交回仓库。

`application-prod.example.yml` 里应该始终保留模板值，而不是实际生产凭据。

---

## 9. 当前默认配置说明

### 前端

开发环境默认：

- `VITE_API_BASE_URL=`

这意味着：

- 浏览器请求 `/api`
- 开发时由 Vite 代理到后端

### 后端

`application.yml` 中负责公共配置与 profile 切换。

默认：

```yaml
spring:
  profiles:
    active: dev
```

也就是说：

- 本地默认跑 `dev`
- 生产时可改为 `prod`

---

## 10. 开发环境配置文件说明

### 前端示例

- `frontend/.env.development.example`
- `frontend/.env.production.example`

### 后端示例

- `backend/src/main/resources/application.yml`
- `backend/src/main/resources/application-dev.example.yml`
- `backend/src/main/resources/application-prod.example.yml`

### 实际建议

拉取者通常只需要改这几项：

1. 数据库地址
2. 数据库用户名
3. 数据库密码
4. 允许访问的前端域名
5. 初始管理员账号
6. 初始管理员密码

---

## 11. 管理后台使用方式

管理员登录页：

- `/admin/login`

后台主页面：

- `/admin/guides`

可完成：

1. 查看 GUIDE 列表
2. 新建 GUIDE
3. 编辑 GUIDE

GUIDE 字段统一分为：

- 列表展示：`title`、`subtitle`、`description`、`logoUrl`
- 详情补充：`mainUrl`、`mainLabel`、`subUrl`、`subLabel`、`markdownContent`
- 控制属性：`slug`、`status`、`sortOrder`、`createdBy/At`、`updatedBy/At`

`status` 支持三种状态：

- `DRAFT`：草稿，不在公开列表展示
- `PUBLISH`：正常发布，点击列表卡片后进入 `/guide/{slug}`
- `REDIRECT`：直接跳转，公开展示但点击卡片后前往 `mainUrl`；只要求填写 `mainUrl`

数据库主键 `id` 仅用于内部持久化和管理端编辑路由。旧下载链接、网页版链接、Action 类型和文件 ID 字段已移除。

---

## 12. 公开接口与后台接口

### 公开接口

- `GET /api/public/guides`
- `GET /api/public/guides/{slug}`

### 后台认证接口

- `POST /api/admin/auth/login`
- `GET /api/admin/auth/me`
- `POST /api/admin/auth/logout`

### 后台 GUIDE 接口

- `GET /api/admin/guides`
- `GET /api/admin/guides/{id}`
- `POST /api/admin/guides`
- `PUT /api/admin/guides/{id}`

---

## 13. 生产部署建议

推荐部署方式：

1. 前端静态资源由 Nginx 提供
2. 后端 Spring Boot 独立运行
3. Nginx 反向代理 `/api` 到后端
4. 前后端保持同域

- Session Cookie 更稳定
- 不需要单独处理复杂跨域认证
- 前端配置可以继续使用空 `VITE_API_BASE_URL`

---

## 14. 为什么有 `.example` 文件

因为这是一个准备长期维护并放到远程仓库里的项目。

如果把真实环境配置直接提交到仓库，会带来两个问题：

1. 拉取者不知道哪些参数应该改
2. 容易把真实账号密码、数据库地址误提交出去

所以更合理的方式是：

- 仓库提供可直接参考的模板
- 本地保留真实配置
- `.gitignore` 忽略真实配置

这是对开源协作者更友好的做法。

---

## 15. 已知说明

1. `docs/` 目录当前默认不纳入 Git 提交。
2. 后端仍保留了 `sql/02_seed_admin.sql`，但推荐优先使用“启动自动初始化管理员”。
3. 若本地通过 `127.0.0.1` 和 `localhost` 混用访问，可能造成 Cookie 不同源，开发时建议统一使用一个域名。

---

## 16. 建议贡献方式

如果你准备基于这个项目继续开发，推荐顺序是：

1. 先复制 `.example` 配置文件
2. 跑通前后端
3. 用后台创建一条 GUIDE
4. 确认首页和详情页都能看到它
5. 再开始改样式或功能

---

## 17. 致拉取者

如果你拉下这个仓库后，第一次就能：

1. 配置数据库
2. 启动后端
3. 启动前端
4. 登录后台
5. 新建 GUIDE

那这份 README 就完成了它最重要的任务。

如果你愿意继续完善它，优先保持“个人门户”定位：公开页面服务于 Nobeta 的内容表达，后台负责让这些内容能够长期维护。

---

## 后端 Docker Compose

`infra/docker/docker-compose.backend.yml` 只负责启动同目录下的 `noshow.jar`，不会编译后端或启动数据库。请先执行 Maven `package`，再将产物手动重命名为 `noshow.jar` 并移动到 `infra/docker/`，最后在该目录执行 `docker compose -f docker-compose.backend.yml up -d`。
