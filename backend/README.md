# Noshow 后端 v0.7.2

Go 单进程提供导航、画廊、媒体存储、访客统计和管理员认证。数据保存在 MySQL 和媒体目录中。前端构建与代理路径见 [项目说明](../README.md#全栈部署)。

## 从 0.7.0 或 0.7.1 升级

本次沿用现有表结构、管理员密码哈希、SSO 身份绑定、媒体路径和公开链接。**无需执行 SQL**，不要对已有库重新运行初始化脚本。

1. 暂停写入，备份数据库和原媒体根目录。若文件只保存在旧容器内，在移除容器前先把整个目录复制到宿主机。保留日期子目录和旧版 `gallery/`、`files/` 子目录的层级。
2. 沿用原 `.env`，对照 [配置示例](../infra/docker/.env.example) 补齐变量。原先只写在 Spring YAML 中的配置需转为进程环境变量。单主机的 `jdbc:mysql://` 地址可继续使用，数据库账号和密码分别传入。
3. Compose 部署时，把 `NOSHOW_MEDIA_SOURCE` 指向备份后核对过的宿主机媒体目录，使用绝对路径。`NOSHOW_STORAGE_ROOT_PATH` 是容器内挂载点，默认 `/data/noshow`。确保容器用户 `10001:10001` 有读写权限。直接运行二进制时，只需将 `NOSHOW_STORAGE_ROOT_PATH` 指向原目录。
4. 如已配置 `NOSHOW_UPLOAD_IMAGE_ALLOWED_EXTENSIONS`，在原列表末尾添加 `,svg`。未设置时默认允许 `jpg,jpeg,png,gif,webp,bmp,svg`。
5. 先替换后端，再部署重新构建的前端。用一条原有的 `/i/` 和 `/f/` 链接核对存储。管理会话保存在内存中，升级或重启后需重新登录，已启用 SSO 的站点会自动发起授权。

## 首次部署

使用 [init.sql](../infra/mysql/init.sql) 创建 MySQL 数据库和表。从 0.6.0 升级时，先备份数据库与媒体目录，执行一次 [v0.7.0_update.sql](../infra/mysql/v0.7.0_update.sql)，再按上面的步骤升级。

### 直接运行

在仓库的 `backend` 目录，用 Go 1.26 或更高版本执行以下命令。测试使用临时目录、模拟数据库和模拟 HTTP 传输，无需运行 MySQL 或认证中心。

```sh
go mod download
go test ./...
go build -trimpath -o noshow .
```

程序只读取进程环境变量。通过终端或进程管理器注入配置后，执行 `./noshow`。以下为本地开发的基本设置，数据库密码通过 `NOSHOW_DATASOURCE_PASSWORD` 单独注入。

```sh
export NOSHOW_DATASOURCE_URL='mysql://127.0.0.1:3306/noshow?serverTimezone=Asia/Shanghai&useSSL=false'
export NOSHOW_DATASOURCE_USERNAME=noshow
export NOSHOW_SERVER_PORT=8081
export NOSHOW_STORAGE_ROOT_PATH=./data
export NOSHOW_CORS_ALLOWED_ORIGINS=http://localhost:5173
export NOSHOW_SESSION_COOKIE_SECURE=false
```

数据库地址支持 `serverTimezone` 和 `useSSL`。生产环境按数据库要求设置 TLS，前端使用 HTTPS，设置 `NOSHOW_SESSION_COOKIE_SECURE=true`，允许的前端源用逗号分隔。会话 Cookie 始终启用 HttpOnly，SameSite 默认为 Lax。

### Docker Compose

只在首次部署且没有 `.env` 时，从示例创建配置。填写容器可访问的 MySQL 地址、凭据、前端来源和登录方式。

```sh
cd infra/docker
test -f .env || cp .env.example .env
# 编辑 .env，完成配置后构建并启动
docker compose -f docker-compose.backend.yml up -d --build backend
```

[Compose](../infra/docker/docker-compose.backend.yml) 默认使用命名卷 `noshow-media`，监听端口示例为 `8080`。从旧版升级时请先按上述步骤挂载原媒体目录。

## 管理员与 SSO

空库可临时设置 `NOSHOW_INIT_ADMIN_ENABLED=true`，配置 `NOSHOW_INIT_ADMIN_USERNAME`、`NOSHOW_INIT_ADMIN_PASSWORD` 和 `NOSHOW_INIT_ADMIN_DISPLAY_NAME`。首次创建后关闭初始化并移除初始密码。已有管理员时会跳过创建。

程序默认使用本地密码登录。Compose 示例已启用 SSO，使用本地密码时请改为 `NOSHOW_SSO_ENABLED=false`。启用 SSO 前，按 [Para Auth 接入说明](../docs/SSO.md) 将 `issuer` 和 `subject` 绑定到已启用的本地管理员。启用后本地密码登录关闭，前端在管理会话缺失或过期时自动发起授权。恢复会话后不会自动重发写请求。

## SVG 图片

图片素材与导航图标共用上传接口。SVG 保留原文件，跳过 WebP 转换。请使用带 `xmlns="http://www.w3.org/2000/svg"` 的独立 SVG。支持常见图形、渐变、滤镜、文档内引用和部分声明式动画。脚本、事件属性、外部链接、DTD、`foreignObject` 及不支持的元素会被拒绝。

反向代理应将 `/i/` 与 `/f/` 原样转发到后端，保留 `Content-Type`、`Content-Security-Policy`、`X-Content-Type-Options` 和 `Content-Disposition` 响应头。直接用静态目录提供上传文件会绕过这些限制。

## 接口速查

| 功能 | 接口 |
| --- | --- |
| 公开导航 | `GET /api/public/guides` 与 `GET /api/public/guides/{slug}` |
| 公开画廊 | `GET /api/public/gallery-images` 及其 `/tags`、`/{id}` 子路径，仅返回展示中的图片及标签。单图查询对隐藏和不存在的作品均返回 404 |
| 访客痕迹 | `GET /api/public/presence` 通过 `X-Noshow-Visit` 接收标签页的随机 UUID v4，返回单实例活跃数 |
| 导航与媒体管理 | `/api/admin/guides`、`/api/admin/images`、`/api/admin/files` |
| 图片上传 | `POST /api/admin/images` 支持表单参数 `shown`，默认 `false`，传 `true` 可在上传时直接展出 |
| 图片信息 | `PATCH /api/admin/images/{id}` 接收 `displayName`、`tags`、`shown`。只传名称时保留其余字段，空标签数组会清空标签 |

图片列表支持 `cursor`、`limit`、`q`、`tag` 和 `sort=newest|oldest|title`，管理端可加 `shown`。下一页使用返回的 `nextCursor`，改变筛选或排序时清空游标。

管理写请求需携带同会话 `GET /api/admin/auth/csrf` 返回的令牌。前端已自动处理。
