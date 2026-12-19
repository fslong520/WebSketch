/**
 * WebSketch - State & Constants
 * 最先加载，定义全局 state、ICONS、工具/模式/动作定义、纯函数
 */
'use strict';

// 防抖
function debounce(fn, delay) {
  let t = null;
  return function(...args) {
    if (t) clearTimeout(t);
    t = setTimeout(() => { fn.apply(this, args); t = null; }, delay);
  };
}

// 指数移动平均防抖
function smoothPoint(rawX, rawY) {
  if (state.smoothLevel === 0) return { x: rawX, y: rawY };
  if (state._smoothLastX === undefined) {
    state._smoothLastX = rawX;
    state._smoothLastY = rawY;
    return { x: rawX, y: rawY };
  }
  const alpha = 1 / (1 + state.smoothLevel * 2);
  const sx = alpha * rawX + (1 - alpha) * state._smoothLastX;
  const sy = alpha * rawY + (1 - alpha) * state._smoothLastY;
  state._smoothLastX = sx;
  state._smoothLastY = sy;
  return { x: sx, y: sy };
}

const state = {
  enabled: false, tool: 'brush', color: '#e74c3c', lineWidth: 3,
  opacity: 1, fontSize: 18, fontFamily: 'Microsoft YaHei, sans-serif',
  isDrawing: false, startX: 0, startY: 0,
  history: [], historyIndex: -1, maxHistory: 50,
  fillEnabled: false, dashEnabled: false, gridEnabled: false,
  showColorPalette: false,
  // 对象系统
  objects: [],
  selectedObjects: [],
  isDragging: false,
  isRotating: false,
  dragOffsetX: 0, dragOffsetY: 0,
  rotationAngle: 0,
  rotationStartX: 0,
  lastMouseX: 0,
  penDetected: false,
  // 截图功能
  isScreenshotMode: false,
  screenshotStartX: 0,
  screenshotStartY: 0,
  screenshotEndX: 0,
  screenshotEndY: 0,
  // 工具栏拖动
  isDraggingToolbar: false,
  toolbarOffsetX: 0,
  toolbarOffsetY: 0,
  // 工具栏收起
  isToolbarCollapsed: false,
  collapsedLeft: null,
  collapsedTop: null,
  // 工具栏拖拽改尺寸
  isResizingToolbar: false,
  resizeDir: '',
  resizeStartX: 0,
  resizeStartY: 0,
  resizeStartW: 0,
  resizeStartH: 0,
  toolbarPrefWidth: null,
  toolbarPrefHeight: null,
  // 计数圆圈
  counterNumber: 1,
  // 取色器
  isPickingColor: false,
  // 文字编辑状态
  editingTextIndex: null,
  // 框选
  isMarqueeSelecting: false,
  marqueeStartX: 0,
  marqueeStartY: 0,
  marqueeEndX: 0,
  marqueeEndY: 0,
  // 防抖平滑
  smoothLevel: 0
};

const ICONS = {
  brush: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20c2.8 0 5-2.2 5-5 0-1.1-.9-2-2-2s-2 .9-2 2c0 1.7-1.3 3-3 3 .5 1.2 1.2 2 2 2Z"/><path d="m14.5 4.5 5 5L10 19H5v-5L14.5 4.5Z"/><path d="m13 6 5 5"/></svg>',
  eraser: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16 9.5-9.5a2.1 2.1 0 0 1 3 0l2 2a2.1 2.1 0 0 1 0 3L10 20H6l-2-2a1.4 1.4 0 0 1 0-2Z"/><path d="m9 11 4 4"/><path d="M14 20h6"/></svg>',
  text: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14"/><path d="M12 6v12"/><path d="M9 18h6"/></svg>',
  hand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 11V6a1.5 1.5 0 0 1 3 0v5"/><path d="M11 11V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M14 11V6a1.5 1.5 0 0 1 3 0v7"/><path d="M17 13v-1.5a1.5 1.5 0 0 1 3 0V14c0 4-2.5 7-7 7h-1.5c-2 0-3.2-.8-4.2-2.2L4 14a1.6 1.6 0 0 1 2.6-1.8L8 14"/></svg>',
  rect: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="6" width="14" height="12" rx="1.5"/></svg>',
  circle: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="7" ry="6"/></svg>',
  line: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5"/><path d="M10 5h9v9"/></svg>',
  counter: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v8"/><path d="M10 10l2-2 2 2"/></svg>',
  coordGrid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M2 12h20" stroke="currentColor" stroke-width="2" fill="none"/><path d="M10 4l2-2 2 2M20 10l2 2-2 2M4 14l-2-2 2-2M14 20l-2 2-2-2" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
  palette: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a8 8 0 0 0 0 16h1.2a1.8 1.8 0 0 0 1.2-3.1 1.5 1.5 0 0 1 1-2.6H17a3 3 0 0 0 3-3C20 7.3 16.4 4 12 4Z"/><circle cx="8.5" cy="11" r=".7"/><circle cx="10.5" cy="8" r=".7"/><circle cx="14" cy="8.5" r=".7"/><circle cx="16" cy="11.5" r=".7"/></svg>',
  picker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 5 5 5"/><path d="m13 6 5-2 2 2-2 5-9.5 9.5H5v-3.5L13 6Z"/><path d="M7 17h4"/></svg>',
  fill: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 6-6 6 6-6 6-6-6Z"/><path d="M18 14c1.2 1.2 2 2.4 2 3.2a2 2 0 0 1-4 0c0-.8.8-2 2-3.2Z"/></svg>',
  dash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h4"/><path d="M11 12h2"/><path d="M16 12h4"/></svg>',
  grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16"/><path d="M4 16h16"/><path d="M8 4v16"/><path d="M16 4v16"/></svg>',
  counterReset: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7"/><path d="M12 8v8"/><path d="M10 10l2-2 2 2"/><path d="M19 5v5h-5"/></svg>',
  camera: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 8h3l1.5-2h3L15 8h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="3"/></svg>',
  undo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7 5 11l4 4"/><path d="M5 11h9a5 5 0 0 1 0 10h-2"/></svg>',
  redo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 7 4 4-4 4"/><path d="M19 11h-9a5 5 0 0 0 0 10h2"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M8 7l1-3h6l1 3"/><path d="m7 7 1 13h8l1-13"/></svg>',
  save: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h12l2 2v12H5V5Z"/><path d="M8 5v6h8"/><path d="M8 19v-5h8v5"/></svg>',
  select: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="2" ry="2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3"/><circle cx="4" cy="4" r="2.5" fill="currentColor" stroke="none"/></svg>',
  mirrorH: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16" stroke="currentColor" stroke-width="1.5"/><path d="m8 8-4 4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="m16 8 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mirrorV: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16" stroke="currentColor" stroke-width="1.5"/><path d="m8 16 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><path d="m8 8 4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  collapse: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.5 12 15l6-5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  expand: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 14.5 12 9l6 5.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};

const TOOL_DEFS = [
  { tool: 'brush', label: 'tool_brush', key: 'B', icon: 'brush' },
  { tool: 'eraser', label: 'tool_eraser', key: 'E', icon: 'eraser' },
  { tool: 'text', label: 'tool_text', key: 'T', icon: 'text' },
  { tool: 'hand', label: 'tool_hand', key: 'H', icon: 'hand' },
  { tool: 'rect', label: 'tool_rect', key: 'R', icon: 'rect' },
  { tool: 'circle', label: 'tool_circle', key: 'C', icon: 'circle' },
  { tool: 'line', label: 'tool_line', key: 'L', icon: 'line' },
  { tool: 'arrow', label: 'tool_arrow', key: 'A', icon: 'arrow' },
  { tool: 'counter', label: 'tool_counter', key: 'N', icon: 'counter' },
  { tool: 'select', label: 'tool_select', key: 'V', icon: 'select' },
  { tool: 'coord-grid', label: 'tool_coord_grid', key: 'X', icon: 'coordGrid' }
];

const MODE_DEFS = [
  { id: 'wph-fill-btn', label: 'mode_fill', icon: 'fill', stateKey: 'fillEnabled' },
  { id: 'wph-dash-btn', label: 'mode_dash', icon: 'dash', stateKey: 'dashEnabled' },
  { id: 'wph-grid-btn', label: 'mode_grid', icon: 'grid', stateKey: 'gridEnabled' },
  { id: 'wph-reset-counter', label: 'mode_reset_counter', icon: 'counterReset', action: 'resetCounter' }
];

const ACTION_DEFS = [
  { action: 'screenshot', label: 'action_screenshot', icon: 'camera' },
  { action: 'undo', label: 'action_undo', icon: 'undo' },
  { action: 'redo', label: 'action_redo', icon: 'redo' },
  { action: 'clear', label: 'action_clear', icon: 'trash' },
  { action: 'save', label: 'action_save', icon: 'save' }
];

function icon(name) {
  return ICONS[name] || '';
}

// 模块级 DOM 引用（由 create* 函数初始化）
let overlay, canvas, ctx, toolbar, textInput, previewCanvas, previewCtx;
let _screenshotCanvas, _screenshotCtx; // 截图选区预览
