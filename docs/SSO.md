# SSO 接入说明

NoShow 从 v0.6.0 开始支持作为 RP（接入应用）使用 Para Auth 登录。Para Auth 负责认证用户，NoShow 独立管理管理员权限。

接入使用 OIDC 授权码流程、`client_secret_basic`、`openid` 和 S256 PKCE。后端校验 state、ID Token 的签名、issuer、audience、有效期及 nonce；客户端密钥不发送到前端。

## 启用 SSO

### 1. 数据库升级与管理员绑定

从 v0.6.0 升级时执行 [v0.7.0 增量脚本](../infra/mysql/v0.7.0_update.sql)，已有管理员绑定继续生效。新部署执行 [全量初始化脚本](../infra/mysql/init.sql)，其中包含 `admin_sso_identity` 表。

绑定前需要已有 NoShow 本地管理员账号。在 Para Auth 获取该用户的稳定 `subject`（OIDC 的 `sub`），将它关联到正确的 `admin_user.id`：

```sql
INSERT INTO admin_sso_identity (issuer, subject, admin_id)
VALUES ('https://nobeta.cn/auth', '替换为管理员的 subject', 1);
```

`issuer` 必须与认证中心签发值完全一致。不要用用户名或 Auth 的数字账号 ID 代替 subject。

只有已绑定且本地 `admin_user.enabled = 1` 的用户能访问管理页面。Auth 的管理员身份不会自动获得 NoShow 权限。删除绑定或停用本地管理员，会在下一次管理接口请求时使其会话失效。Guide 和媒体的所有权仍使用本地管理员 ID。

### 2. 注册 Para Auth 客户端

在 Para Auth 登记机密客户端：

- 客户端认证：`client_secret_basic`。
- 授权类型：`authorization_code`。
- scope：仅 `openid`。
- PKCE：建议开启 `requireProofKey`，NoShow 始终发送 S256 挑战。
- 回调地址：例如 `https://nobeta.cn/login/oauth2/code/para`，必须精确登记。

保存公开 `client_id` 和客户端密钥。客户端内部记录 ID 与公开 `client_id` 不同，配置时使用后者。

### 3. 配置环境变量

首次使用 Docker 部署时，将 [`.env.example`](../infra/docker/.env.example) 复制为 `.env`，填写数据库、客户端等实际配置。Compose 已通过 `env_file` 加载该文件。

```dotenv
NOSHOW_SSO_ENABLED=true
PARA_AUTH_ISSUER=https://nobeta.cn/auth
PARA_AUTH_CLIENT_ID=replace_with_registered_client_id
PARA_AUTH_CLIENT_SECRET=replace_with_client_secret
PARA_AUTH_REDIRECT_URI=https://nobeta.cn/login/oauth2/code/para
NOSHOW_FRONTEND_URL=https://nobeta.cn
NOSHOW_INIT_ADMIN_ENABLED=false
```

| 变量 | 说明 |
| --- | --- |
| `NOSHOW_SSO_ENABLED` | `true` 启用 SSO，默认 `false` |
| `PARA_AUTH_ISSUER` | 默认 `https://nobeta.cn/auth`，不带尾部斜杠 |
| `PARA_AUTH_CLIENT_ID` | 已登记的公开 client_id，启用 SSO 时必填 |
| `PARA_AUTH_CLIENT_SECRET` | 客户端密钥，启用 SSO 时必填，仅后端持有 |
| `PARA_AUTH_REDIRECT_URI` | 与登记值完全一致的完整回调 URL |
| `NOSHOW_FRONTEND_URL` | 前端源，不带尾部斜杠，用于登录成功或失败后的跳转 |

默认开发回调为 `http://localhost:5173/login/oauth2/code/para`，默认前端源为 `http://localhost:5173`。生产环境必须显式设置这两个地址。使用 HTTP 本地回调需要 Para Auth 显式允许本地 HTTP。Vite 已配置开发授权入口与回调代理。

若旧版媒体文件保存在容器内，先将媒体目录备份到宿主机，将 `NOSHOW_MEDIA_SOURCE` 设为宿主机目录的绝对路径，确认挂载到 `NOSHOW_STORAGE_ROOT_PATH` 后数据完整。重建容器会丢失其可写层中的文件。

修改 `.env` 后，在仓库的 `infra/docker` 目录执行以下命令，构建并重新创建后端容器。

```bash
docker compose -f docker-compose.backend.yml up -d --build --force-recreate backend
```

直接运行 Go 可执行文件时，由进程管理器注入上述环境变量。程序不会自动读取 `.env`。

## Nginx 配置

前后端同源部署时，HTTPS `server` 块至少需要以下代理规则。这里 NoShow 后端监听 `8080`：

```nginx
# NoShow API
location ^~ /api/ {
    proxy_pass http://127.0.0.1:8080;
}

# NoShow 发起 SSO 登录
location ^~ /oauth2/ {
    proxy_pass http://127.0.0.1:8080;
}

# NoShow 接收 Para Auth 回调
location ^~ /login/oauth2/ {
    proxy_pass http://127.0.0.1:8080;
}
```

`proxy_pass` 不加末尾 `/`，保留原始请求路径。授权入口和回调不能落入前端的 `try_files ... /index.html`，否则浏览器会收到 SPA 页面而无法完成登录。`/auth/...` 是 Para Auth 自身的路径，由认证中心的代理规则处理。

在 `server` 块设置通用代理头：

```nginx
proxy_set_header Host $host;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Host $host;
proxy_set_header X-Forwarded-Proto $scheme;
```

检查并重载 Nginx；容器部署时在 Nginx 容器内执行：

```bash
nginx -t && nginx -s reload
```

## 登录、退出与关闭 SSO

启用 SSO 后，首页、画廊与公开导航无需登录。进入管理页面时，前端先确认 NoShow 会话。会话不存在会自动跳转到 `/oauth2/authorization/para`。如果 Para Auth 仍有登录态并允许本次授权，可直接回到管理页。需要登录或确认授权时由 Para Auth 展示相应页面。

授权成功后，后端固定跳转到前端 `/admin/login?sso=complete`。这是站内落地页，注册到认证中心的回调地址仍是 `/login/oauth2/code/para`。前端通过 `/api/admin/auth/me` 验证新会话后，恢复当前标签页之前访问的受保护管理路由。目标路径暂存在 `sessionStorage`，拿到即删除。存储不可用或路由无效时回到 `/admin/guides`。

未绑定、授权失败或回调后无法取得会话时，前端停止自动跳转，显示原因和重试入口。原本的本地密码登录接口返回 `403 SSO_REQUIRED`，旧本地密码会话不能继续访问管理接口。

主动退出后回到首页，只清除 NoShow 本地会话，Para Auth 中心会话仍保留，下次进入管理页可以复用。中心停用或撤销授权不会主动通知 NoShow 注销本地会话；需要立即撤销 NoShow 管理权限时，删除本地绑定或停用本地管理员。

关闭 SSO 时设置：

```dotenv
NOSHOW_SSO_ENABLED=false
```

重新创建后端容器后，登录页恢复本地账号密码登录。用于登录的本地管理员必须已启用且有有效密码。已有管理员无需启用自动初始化；新安装如需初始化账号，再临时启用 `NOSHOW_INIT_ADMIN_ENABLED` 并设置初始化账号和强密码。

## 会话与接口调用

Go 后端在单个实例的内存中保存会话。连续 30 分钟没有访问管理接口或服务重启后，需重新建立会话。生产 HTTPS 部署使用 HttpOnly、Secure、SameSite=Lax 会话 Cookie。本地 HTTP 调试需将 Secure 设为 `false`。

写操作需要 CSRF 令牌。先携带同一会话 Cookie 请求 `GET /api/admin/auth/csrf`，再将返回的 `token` 放入返回的 `headerName` 指定的请求头。登录后重新获取令牌。NoShow 前端已经自动处理。

管理业务接口返回 401 或 403 时，前端会合并并发检查，通过 `/api/admin/auth/me` 复核会话。会话失效时才重新登录。权限不足或令牌校验失败且会话仍有效时，保留原请求错误。登录恢复后不会自动重发保存、删除或上传请求。整页跳转可能丢失尚未保存的编辑内容。

## 部署验证与排查

1. `GET /api/admin/auth/config` 应返回 200，`data.ssoEnabled` 为 `true`。
2. 请求授权入口应返回 302，跳转到 Para Auth 的授权端点：

   ```bash
   curl -sS -D - -o /dev/null https://nobeta.cn/oauth2/authorization/para
   ```

3. 已绑定管理员直接打开 `/admin/images`，完成授权后应回到该页。未绑定账号应显示无权限提示并停止重定向。
4. 匿名访问 `/api/admin/auth/me` 应返回 401，退出后也不能访问管理接口。
5. 保留认证中心的登录态，仅使 NoShow 会话过期，再切换管理页。应自动恢复身份并回到目标页。
6. 删除管理员绑定或停用本地账号后，其下一次管理请求应被拒绝。

| 现象 | 排查方向 |
| --- | --- |
| 授权入口返回 200 HTML | 缺少 `/oauth2/` 代理，请求落入 SPA 回退 |
| 登录后回调显示前端错误页 | 检查 `/login/oauth2/` 是否代理到 NoShow 后端 |
| 配置接口返回 401 | 检查部署的后端版本以及 `/api/` 代理目标 |
| 管理页仍显示本地密码 | 检查 `NOSHOW_SSO_ENABLED` 及容器是否重新创建 |
| Para Auth 拒绝回调 | 核对客户端登记值与 `PARA_AUTH_REDIRECT_URI` 是否精确一致 |
| 已认证但显示无管理权限 | 核对 issuer、subject、本地管理员 ID 和 enabled 状态 |
| 登录后请求仍返回 401 | 检查 Cookie、访问域名、HTTPS 及前后端是否同源 |
| 写操作返回 403 | 检查管理员权限和同会话 CSRF 令牌 |

Go 测试通过模拟 HTTP 传输和数据库响应，验证授权回调、Token 兑换、JWKS 验签、PKCE、nonce、issuer、audience、有效期、重放拒绝及管理员绑定。上线时仍需使用已登记客户端和真实管理员完成登录验证。
