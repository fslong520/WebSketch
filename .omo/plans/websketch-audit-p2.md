# WebSketch 审计续作计划 (P2/P3)

## 概述
基于深度审计的后续优化：i18n 补全、工具链、性能优化。

---

## TODOs

### T1: i18n 补全（真实 bug）
- [x] 1. 提取 content.js 工具栏中所有硬编码中文到 _locales（工具提示、标签、提示文字）
- [x] 2. 提取 popup.js/popup.html 中硬编码中文（页脚"支持中文输入 ✓"等）
- [x] 3. content.js 中通过 chrome.i18n.getMessage() 读取
- [x] 4. 英文 locale 补充对应英文文案

### T2: 工具链
- [x] 5. 添加 package.json（name, scripts: lint, type: module 不适用则省略）
- [x] 6. 添加 .eslintrc（env: webextensions, browser, es2022）
- [x] 7. 运行 eslint 修复可自动修复的问题

### T3: 性能优化（脏矩形）
- [x] 8. redrawCanvas 改为仅重绘变更区域（或分层：静态层 + 动态预览层）
- [x] 9. 验证 freehand 绘制帧率改善

### T4: 模块化拆分
- [x] 10. content.js 拆分为 state.js / render.js / tools.js / screenshot.js / main.js（ES module）
- [x] 11. 更新 manifest 注入方式（"world": "MAIN" 或 module 加载）

## 依赖关系
- T1 独立（i18n）
- T2 独立（工具链）
- T3 依赖 T1 完成后（同文件 content.js）
- T4 大重构，依赖 T1/T2/T3 稳定后执行

## 验收标准
- 切换浏览器语言为英文时，UI 显示英文
- eslint 无 error
- 长笔迹绘制流畅
- 模块拆分后功能不变
