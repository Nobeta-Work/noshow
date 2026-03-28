# Faramita 项目安装指南

## 前置要求

- Node.js >= 20.19.0 或 >= 22.12.0
- npm 或 yarn 或 pnpm

## 安装步骤

### 1. 安装项目依赖

```bash
npm install
```

### 2. 安装必需的开发依赖和运行时依赖

由于权限问题，可能需要手动安装以下依赖：

```bash
# 开发依赖
npm install -D tailwindcss postcss autoprefixer

# 运行时依赖
npm install @vueuse/core lucide-vue-next
```

或者一次性安装：

```bash
npm install -D tailwindcss postcss autoprefixer && npm install @vueuse/core lucide-vue-next
```

### 3. 初始化 Tailwind CSS（如果需要）

如果 `tailwind.config.js` 和 `postcss.config.js` 已存在，可以跳过此步骤。

```bash
npx tailwindcss init -p
```

### 4. 启动开发服务器

```bash
npm run dev
```

### 5. 构建生产版本

```bash
npm run build
```

## 项目结构

```
src/
├── assets/           # 静态资源
│   ├── icons/        # 导航图标（PNG/SVG）
│   └── styles/       # 全局样式
├── components/        # Vue 组件
│   ├── Header.vue    # 头部（Logo + 主题切换）
│   ├── NavCard.vue   # 导航卡片
│   └── Footer.vue    # 页脚（ICP 信息）
├── composables/      # 组合式函数
│   └── useTheme.ts   # 主题管理
├── config/           # 配置文件
│   └── navConfig.ts  # 导航链接配置
├── layouts/          # 布局组件
│   └── DefaultLayout.vue
├── utils/            # 工具函数
│   └── iconHelper.ts # 图标路径处理
└── views/            # 页面视图
    └── Home.vue      # 主页
```

## 配置导航链接

编辑 `src/config/navConfig.ts` 文件，添加或修改导航项：

```typescript
export const NAV_LINKS: NavLink[] = [
  {
    id: 1,
    title: "彼岸论坛",
    subtitle: "Faramita BBS",
    url: "https://faramita.online/bbs",
    iconPath: "@/assets/icons/bbs-logo.png", // 或使用 "/src/assets/icons/bbs-logo.png"
    description: "A space for deep thoughts and connections."
  },
  // 添加更多导航项...
];
```

## 添加图标

1. 将图标文件（PNG/SVG）放入 `src/assets/icons/` 目录
2. 在 `navConfig.ts` 中配置图标路径
3. 推荐图标尺寸：64x64 像素或更高

## 主题切换

项目支持明暗主题切换：
- 点击右上角的主题切换按钮
- 主题选择会自动保存到 `localStorage`
- 刷新页面后主题设置会保持

## 技术栈

- **Vue 3** (Composition API)
- **TypeScript** (严格模式)
- **Tailwind CSS** (样式框架)
- **Vite** (构建工具)
- **VueUse** (工具库，用于主题管理)
- **Lucide Vue Next** (图标库)

## 浏览器支持

- Chrome/Edge (最新版本)
- Firefox (最新版本)
- Safari (最新版本)

## 故障排除

### 图标不显示

- 检查图标路径是否正确
- 确保图标文件存在于 `src/assets/icons/` 目录
- 检查浏览器控制台是否有 404 错误

### 主题切换不工作

- 确保已安装 `@vueuse/core`
- 检查浏览器控制台是否有错误
- 清除 `localStorage` 后重试

### 样式不生效

- 确保已安装 `tailwindcss`、`postcss` 和 `autoprefixer`
- 检查 `tailwind.config.js` 和 `postcss.config.js` 是否存在
- 重启开发服务器
