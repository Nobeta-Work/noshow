# Noshow

<p align="center">
    <a href="https://nobeta.cn"><img src="https://nobeta.cn/i/2026/08/01/8e7e87.webp" width="30%"/></a>
    <br>
    <a href="https://nobeta.cn">Noshow</a> | <a href="https://nobeta.cn"><em>v0.6.0</em></a>
</p>

Noshow 是一个极简个人门户网站，支持 **前端静态** / **前后端分离部署**，采用 Vue3 + SpringBoot 技术栈。

## 静态部署

静态部署只需要 `frontend` 文件夹。将 `frontend/src/config/guideProjects.ts` 中的 `GUIDE_DATA_SOURCE` 设置为 `STATIC`，并维护同一文件内的 `GUIDE_PROJECT_CONFIG`，即可生成不依赖后端的个人门户。

Guide 配置支持与管理端一致的公开属性：

| 属性 | 说明 |
| --- | --- |
| `slug` | 详情页路径标识，只支持小写字母、数字和连字符 |
| `title`、`subtitle`、`description` | 首页卡片展示内容 |
| `logoUrl` | Logo 地址，可使用 HTTP 地址、站内路径或导入的本地图片；填写 `null` 可隐藏 |
| `mainUrl`、`mainLabel` | 详情页主链接与文案 |
| `subUrl`、`subLabel` | 详情页副链接与文案 |
| `markdownContent` | 详情页 Markdown 正文 |
| `status` | `PUBLISH`、`REDIRECT` 或 `DRAFT` |
| `sortOrder` | 首页排序值，数值越小越靠前 |

状态行为：

- `PUBLISH`：显示在首页，点击后进入 `/guide/:slug` 详情页。
- `REDIRECT`：显示在首页，点击后直接打开 `mainUrl`；必须配置 `mainUrl`，其余详情字段会被忽略。
- `DRAFT`：保留配置但不出现在首页，也不能通过静态详情路由访问。

配置示例：

```ts
{
  slug: 'project-name',
  title: 'Project',
  subtitle: '项目副标题',
  description: '用于首页卡片的一句话简介',
  logoUrl: '/icons/project.png',
  mainUrl: 'https://example.com',
  mainLabel: '访问项目',
  subUrl: 'https://github.com/example/project',
  subLabel: '查看源码',
  markdownContent: '# Project\n\n使用 Markdown 编写详情。',
  status: 'PUBLISH',
  sortOrder: 10,
}
```

完成配置后，在 `frontend` 目录执行 `npm install` 和 `npm run build`，将生成的 `dist` 目录部署到任意静态托管服务即可。静态服务器需要将未知路径回退到 `index.html`，以支持详情页刷新。

保留 `AUTO` 模式时，前端会优先请求后端 Guide 接口；连接失败后自动降级到本地配置。

## 全栈部署

*v0.6.0* 引入 SSO(RP) 支持，可以参阅 [SSO 说明](./docs/SSO.md) 查看开关 SSO 支持的详情。

全栈部署除了前端外，需求后端 `SpringBoot + MySQL` 提供服务。*当然，通过接口解耦，你可以自己自定义/改进后端*。

项目 `infra` 文件夹提供了 MySQL 初始化脚本与后端 `docker-compose` 配置。

## 效果展示

*前端主页效果如下*

![主页](https://nobeta.cn/i/2026/08/20/ffd935.webp)
