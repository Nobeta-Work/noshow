 # 新增 Guide 项目规范（模板）

 本文件为团队成员添加新的 Guide 项目（例如：`/guide/xxx`）时的标准操作流程与示例，目的是保证项目结构一致、路由自动生效、导航自动生成、文档可读性良好。

 核心原则
 - 简单：新增项目应只需增加资源与一条配置项，系统自动接入。
 - 可替换：内容（例如安装包、README）可替换为同名文件无需修改代码。
 - 规范化：统一命名与路径约定，降低维护成本。

 命名与路径约定
 - slug（路径标识）：使用小写短横命名，例如 `worlds`、`chat`。最终路由为 `/guide/{slug}`。
 - 图标：放在 `src/assets/icons/`，建议 PNG，命名格式 `{slug}-logo.png`。
 - Markdown 文档：放在 `src/content/{SLUG}.md`，例如 `src/content/WORLDS.md`（可以全部大写或小写，保持一致性）。
 - 下载文件：放在 `public/downloads/`，命名建议包含项目名，例如 `Faramita Worlds Setup.exe`（当前可先用 `.txt` 占位）。

 添加流程（一步到位）
 1. 添加图标文件
    - 将图标放入 `src/assets/icons/{slug}-logo.png`。
 2. 添加 Markdown 文档
    - 将项目介绍存为 `src/content/{SLUG}.md`，内容将被渲染为 HTML。
 3. 添加下载占位资源
    - 将安装包或占位文件放入 `public/downloads/`，保持文件名与引用一致。
 4. 在配置中心注册项目
    - 打开 `src/config/guideProjects.ts`，按下述示例新增一项：

 ```ts
 import myLogo from '@/assets/icons/myproject-logo.png'
 import myMarkdown from '@/content/MYPROJECT.md?raw'

 {
   id: 2,
   slug: 'myproject',
   title: '示例项目',
   subtitle: 'Example Project',
   iconPath: myLogo,
   description: '一句话描述',
   downloadHref: '/downloads/MyProject%20Setup.exe',
   downloadLabel: '下载 MyProject 安装包',
   webVersionUrl: '/guide/myproject',
   webVersionLabel: '前往网页版',
   markdownContent: myMarkdown,
 }
 ```

 说明：
 - `id` 应唯一，通常按顺序递增。首页导航 `src/config/navConfig.ts` 已从 `GUIDE_PROJECTS` 自动生成条目。
 - `markdownContent` 使用 `?raw` 导入并由 Markdown 渲染器（项目中使用 `markdown-it`）转换为 HTML。

 路由与页面
 - 系统已支持两种访问方式：显式路由 `/guide/worlds`（如果需要单独引用），以及通用路由 `/guide/:slug`（自动匹配 `guideProjects` 中的 `slug`）。
 - 页面组件位置：`src/views/GuideProject.vue`（通用模板），`src/views/GuideWorlds.vue` 为 `worlds` 的包装页（直接复用通用模板）。

 检查点（PR 前自检）
 - 图标已存在且路径正确。
 - Markdown 内容无严重语法问题（可本地预览）。
 - `public/downloads/` 中有占位文件或正式安装包，链接可访问。
 - 在 `src/config/guideProjects.ts` 中已经新增配置项并无 TypeScript 错误（运行 `npm run type-check`）。

 示例：为 `chat` 新建项目的最短步骤
 1. 复制图标 `chat-logo.png` → `src/assets/icons/chat-logo.png`
 2. 创建 `src/content/CHAT.md` 并填写介绍
 3. 上传占位安装包 `public/downloads/Chat%20Setup.txt`
 4. 在 `src/config/guideProjects.ts` 中追加配置（参考示例代码）
 5. 运行 `npm run type-check`，确认无错误。

 后续改进建议
 - 可引入更强的 Markdown 渲染（代码高亮、表格样式）并统一 Markdown 样式。
 - 如果需要国际化，建议把 `title/subtitle/description` 移到 i18n 文件中。

 ---
 如果你希望我把该流程自动化（例如：脚本生成图标占位、校验 md 语法并创建配置模版），我可以继续实现。
