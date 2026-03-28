# 图标资源目录

将导航卡片的图标文件放在此目录下。

## 使用方式

在 `src/config/navConfig.ts` 中配置图标路径时，使用以下格式：

```typescript
iconPath: new URL('./icons/bbs-logo.png', import.meta.url).href
```

或者使用相对路径（推荐）：

```typescript
iconPath: '/src/assets/icons/bbs-logo.png'
```

## 支持的格式

- PNG
- SVG
- JPG/JPEG
- WebP

## 建议尺寸

- 推荐：64x64 像素或更高
- 最小：32x32 像素
- 格式：PNG（支持透明背景）或 SVG（矢量图）
