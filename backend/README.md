# Noshow 后端 v0.7.1

后端使用 Java 21、Spring Boot、MyBatis 和 MySQL。前端构建与反向代理见 [项目说明](../README.md)。

## 数据库

部署新版服务前，按现有数据库版本确认是否需要执行脚本。脚本默认使用 `noshow` 库。

| 场景 | 脚本 |
| --- | --- |
| 全新安装 | [init.sql](../infra/mysql/init.sql) 创建数据库和全部表，包括管理员身份绑定表 |
| 从 0.7.0 升级 | 无需执行 SQL，先更新后端，再部署前端 |
| 从 0.6.0 升级 | 先备份数据库和媒体目录，再执行一次 [v0.7.0_update.sql](../infra/mysql/v0.7.0_update.sql) |

0.7.0 的增量脚本新增 `gallery_image.shown` 和 `gallery_image_tag`。已有图片继续展示，新图片默认隐藏。访客痕迹使用内存，无需额外建表。

## 配置与启动

在 `backend` 目录构建。Maven 排除了实际的 `application-dev.yml` 和 `application-prod.yml`，运行时通过外部配置文件或环境变量提供参数。

```sh
mvn clean package -DskipTests
```

- 本地开发可将 [开发模板](src/main/resources/application-dev.example.yml) 复制为同目录的 `application-dev.yml`，修改数据库、媒体路径和管理员凭据后执行下方命令。模板监听 `8081`。
- 生产部署可将 [生产模板](src/main/resources/application-prod.example.yml) 保存为 `/etc/noshow/application-prod.yml`，替换示例值并配置 HTTPS、前端来源与可写的媒体目录。

```sh
# 开发
java -jar target/noshow.jar --spring.profiles.active=dev --spring.config.additional-location=file:./src/main/resources/

# 生产
java -jar target/noshow.jar --spring.profiles.active=prod --spring.config.additional-location=file:/etc/noshow/
```

使用 [Docker Compose](../infra/docker/docker-compose.backend.yml) 时，将 `target/noshow.jar` 复制到 `infra/docker/`，按 [.env.example](../infra/docker/.env.example) 创建同目录 `.env`。示例端口为 `8080`，MySQL 需要从容器内可达。重建容器前确认 `NOSHOW_STORAGE_ROOT_PATH` 指向已挂载的持久化目录。直接运行 JAR 时需自行注入环境变量。

## 管理员与 SSO

空库首次启动可临时启用 `noshow.init-admin.enabled`，配置用户名、强密码和显示名。创建首个管理员后关闭初始化。已有管理员时会跳过创建。

应用默认使用本地密码登录。[Docker 环境变量示例](../infra/docker/.env.example) 已开启 SSO，如使用本地密码，请将 `NOSHOW_SSO_ENABLED` 改为 `false`。

启用 SSO 前，按 [Para Auth 接入说明](../docs/SSO.md) 将 `issuer` 和 `subject` 绑定到已启用的本地管理员。设置 `NOSHOW_SSO_ENABLED=true` 后，本地密码登录关闭，前端会在管理会话缺失或过期时自动发起授权。恢复会话后不会自动重发写请求。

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
