# WebSketch 深度审计修复计划

## 概述
根据深度代码审计结果，修复 P0/P1 级别的代码问题。

---

## TODOs

### T1: 深度清理 content.js（死代码 + 调试日志 + 规范）
- [x] 1. 移除死代码：
   - 整个 Flameshot 编辑模式（enterFlameshotEdit / createFsToolbar / bindFsEditEvents / selectFsTool / redrawFs / drawFsPreview / saveFsState / undoFs / saveFs / copyFs / exitFs 及其关联变量 fsEditCanvas, fsEditCtx, fsObjects, fsHistory, fsHistoryIdx, fsDrawing, fsStartX, fsStartY, fsCurrentPath）
   - state 对象中的 `isFlameshotMode`, `flameshotRect`, `flameshotCanvas`, `flameshotCtx`, `flameshotImage` 字段
   - `captureScreenshot()` 函数
   - `downloadImage()` 函数
   - `handleMouseDown / handleMouseMove / handleMouseUp` 转发函数
   - saveImage 中 UI 隐藏列表里的 `wph-flameshot-overlay`, `wph-fs-edit`, `wph-fs-toolbar`, `wph-fs-style` 引用
- [x] 2. 清理所有 console.log/error 调试语句（共 14 处）
- [x] 3. mirrorGroup 函数中 var 替换为 let/const

### T2: 安全加固
- [x] 4. manifest.json 添加 Content Security Policy

### T3: 代码现代化
- [x] 5. saveState/undo/redo 中 JSON.parse(JSON.stringify()) 替换为 structuredClone()

### T4: 注入逻辑去重 —— background.js 应复用 popup.js 的注入方式
- [x] 6. 统一 content script 注入逻辑：提取为可复用的消息处理模式

## 依赖关系
- T1: 单一文件 content.js，顺序执行内部子任务
- T2: manifest.json，与 T1 无依赖
- T3: content.js，需 T1 完成后执行（同一文件）
- T4: background.js，与 T3 无依赖

## 影响范围
- content/content.js：大幅缩减（约 400 行），清理日志，代码规范
- manifest.json：新增 CSP 字段
- background/background.js：注入逻辑优化

## 验收标准
- Flameshot 死代码完全移除，不影响现有功能（截图、保存、标注均正常）
- 无 console.log 调试输出（production 构建）
- manifest.json 包含 script-src CSP
- structuredClone 替代 JSON 序列化
- 所有测试依然通过
