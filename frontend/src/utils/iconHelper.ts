/**
 * 图标路径处理工具函数
 * 将配置中的图标路径转换为 Vite 可用的路径
 */

/**
 * 处理图标路径
 * @param iconPath 配置中的图标路径（可能包含 @/ 别名）
 * @returns 处理后的路径
 */
export function getIconPath(iconPath: string): string {
  // 如果路径以 @/ 开头，替换为 /src/
  if (iconPath.startsWith('@/')) {
    return iconPath.replace('@/', '/src/')
  }
  // 如果已经是相对路径或绝对路径，直接返回
  return iconPath
}
