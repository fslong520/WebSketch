/**
 * WebSketch - Features
 * 功能函数：画布/工具栏/DOM 创建、截图、取色、计数、历史、状态切换
 */
'use strict';

// ===== 画布/工具栏/DOM 创建 =====

function createOverlay() {
  overlay = document.createElement('div');
  overlay.id = 'wph-overlay';
  overlay.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:2147483646;display:none;pointer-events:none;';
  document.body.appendChild(overlay);
}

function createCanvas() {
  canvas = document.createElement('canvas');
  canvas.id = 'wph-canvas';
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:2147483647;cursor:crosshair;display:none;pointer-events:auto;touch-action:none;';
  setCanvasSize(canvas);
  document.body.appendChild(canvas);
  ctx = canvas.getContext('2d');
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
}

function createPreview() {
  previewCanvas = document.createElement('canvas');
  previewCanvas.id = 'wph-preview';
  previewCanvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:2147483647;pointer-events:none;display:none;';
  setCanvasSize(previewCanvas);
  document.body.appendChild(previewCanvas);
  previewCtx = previewCanvas.getContext('2d');
  previewCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
  previewCtx.lineCap = 'round'; previewCtx.lineJoin = 'round';
}

function createToolbar() {
  toolbar = document.createElement('div');
  toolbar.id = 'wph-toolbar';
  const _ = chrome.i18n.getMessage.bind(chrome.i18n);
  toolbar.innerHTML = `<div class="wph-toolbar-header"><span class="wph-title">${_('toolbar_title')}</span><button class="wph-close" title="${_('toolbar_close')}" aria-label="${_('toolbar_close')}">×</button></div>
    <div class="wph-toolbar-body">
      <div class="wph-tool-group">
        ${TOOL_DEFS.map(t => `<button class="wph-tool${t.tool === state.tool ? ' active' : ''}" data-tool="${t.tool}" title="${_(t.label)} (${t.key})" aria-label="${_(t.label)}">${icon(t.icon)}</button>`).join('')}
      </div>
      <div class="wph-divider"></div>
      <div class="wph-setting-group">
        <label class="wph-label">${_('setting_color')}</label>
        <input type="color" class="wph-color" value="${state.color}">
        <button class="wph-icon-btn" id="wph-color-palette" title="${_('setting_palette')}" aria-label="${_('setting_palette')}">${icon('palette')}</button>
        <button class="wph-icon-btn" id="wph-pick-color" title="${_('setting_picker_with_key')}" aria-label="${_('setting_picker')}">${icon('picker')}</button>
      </div>
      <div class="wph-color-palette" id="wph-color-palette-panel" style="display:none">
        <div class="wph-color-row">
          <span class="wph-color-swatch" data-color="#000000"></span>
          <span class="wph-color-swatch" data-color="#ffffff"></span>
          <span class="wph-color-swatch" data-color="#e74c3c"></span>
          <span class="wph-color-swatch" data-color="#e67e22"></span>
          <span class="wph-color-swatch" data-color="#f1c40f"></span>
        </div>
        <div class="wph-color-row">
          <span class="wph-color-swatch" data-color="#2ecc71"></span>
          <span class="wph-color-swatch" data-color="#3498db"></span>
          <span class="wph-color-swatch" data-color="#9b59b6"></span>
          <span class="wph-color-swatch" data-color="#1abc9c"></span>
          <span class="wph-color-swatch" data-color="#e91e63"></span>
        </div>
      </div>
      <div class="wph-setting-group"><label class="wph-label">${_('setting_line_width')}</label><input type="range" class="wph-range" id="wph-line-width" min="1" max="50" value="${state.lineWidth}"><span class="wph-value" id="wph-line-width-value">${state.lineWidth}</span></div>
      <div class="wph-setting-group"><label class="wph-label">${_('setting_opacity')}</label><input type="range" class="wph-range" id="wph-opacity" min="0.1" max="1" step="0.1" value="${state.opacity}"><span class="wph-value" id="wph-opacity-value">${Math.round(state.opacity * 100)}%</span></div>
      <div class="wph-setting-group"><label class="wph-label">${_('setting_smooth')}</label><input type="range" class="wph-range" id="wph-smooth" min="0" max="5" step="1" value="0"><span class="wph-value" id="wph-smooth-value">0</span></div>
      <div class="wph-setting-group wph-font-group" style="display:none"><label class="wph-label">${_('setting_font_size')}</label><input type="range" class="wph-font-size" min="12" max="72" value="${state.fontSize}"><span class="wph-value">${state.fontSize}px</span></div>
      <div class="wph-divider"></div>
      <div class="wph-mode-group">
        ${MODE_DEFS.map(m => `<button class="wph-mode-btn${m.stateKey && state[m.stateKey] ? ' active' : ''}" id="${m.id}" ${m.stateKey ? `data-toggle="${m.stateKey}"` : `data-action="${m.action}"`} title="${_(m.label)}" aria-label="${_(m.label)}">${icon(m.icon)}<span>${_(m.label)}</span></button>`).join('')}
      </div>
      <div class="wph-divider"></div>
      <div class="wph-mirror-group">
        <button class="wph-action" data-action="mirrorH" title="${_('mirror_horizontal')}">${icon('mirrorH')}</button>
        <button class="wph-action" data-action="mirrorV" title="${_('mirror_vertical')}">${icon('mirrorV')}</button>
      </div>
      <div class="wph-divider"></div>
      <div class="wph-action-group">
        ${ACTION_DEFS.map(a => `<button class="wph-action" data-action="${a.action}" title="${_(a.label)}" aria-label="${_(a.label)}">${icon(a.icon)}</button>`).join('')}
      </div>
    </div>`;
  document.body.appendChild(toolbar);
}

function createTextInput() {
  textInput = document.createElement('div');
  textInput.id = 'wph-text-input';
  textInput.contentEditable = 'plaintext-only';
  if (textInput.contentEditable !== 'plaintext-only') {
    textInput.contentEditable = 'true';
  }
  textInput.style.cssText = [
    'position:fixed',
    'background:transparent',
    'border:none',
    'padding:0',
    'margin:0',
    'z-index:2147483648',
    'display:none',
    'outline:none',
    'white-space:pre-wrap',
    'word-wrap:break-word',
    'overflow:visible',
    'min-width:10px',
    'min-height:1em',
    'pointer-events:auto',
    'caret-color:auto'
  ].join(';');
  document.body.appendChild(textInput);

  textInput.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      commitText();
    }
    if (e.key === 'Escape') {
      textInput.style.display = 'none';
      textInput.textContent = '';
      state.editingTextIndex = null;
      redrawCanvas();
    }
  });

  textInput.addEventListener('blur', () => {
    if (textInput.style.display === 'block') {
      commitText();
    }
  });

  textInput.addEventListener('pointerdown', e => e.stopPropagation());
  textInput.addEventListener('mousedown', e => e.stopPropagation());
  textInput.addEventListener('click', e => e.stopPropagation());
  textInput.addEventListener('focus', e => e.stopPropagation());
}

function commitText() {
  const text = textInput.innerText.trim();
  if (text) {
    if (state.editingTextIndex !== null) {
      state.objects[state.editingTextIndex].text = text;
    } else {
      const rect = textInput.getBoundingClientRect();
      state.objects.push({
        type: 'text',
        x: rect.left, y: rect.top,
        text: text,
        color: state.color,
        fontSize: state.fontSize,
        fontFamily: state.fontFamily,
        opacity: state.opacity
      });
    }
  }
  textInput.style.display = 'none';
  textInput.textContent = '';
  state.editingTextIndex = null;
  redrawCanvas();
  if (text) saveState();
}

function showTextInput(x, y, prefillText, editIndex) {
  if (editIndex !== undefined && editIndex !== null) {
    state.editingTextIndex = editIndex;
    const obj = state.objects[editIndex];
    const styles = [
      'position:fixed',
      `left:${x}px`,
      `top:${y}px`,
      'background:transparent',
      'border:none',
      'padding:0',
      'margin:0',
      'z-index:2147483648',
      'display:block',
      'outline:none',
      'white-space:pre-wrap',
      'word-wrap:break-word',
      'overflow:visible',
      'min-width:10px',
      'min-height:1em',
      'pointer-events:auto',
      'caret-color:auto',
      `font-family:${obj.fontFamily}`,
      `font-size:${obj.fontSize}px`,
      `color:${obj.color}`,
      `line-height:1.2`
    ];
    if (obj.rotation) {
      styles.push(`transform:rotate(${obj.rotation}deg)`);
      styles.push('transform-origin:0 0');
    }
    textInput.style.cssText = styles.join(';');
    textInput.textContent = prefillText || '';
    state.selectedObjects = [];
    redrawCanvas();
  } else {
    state.editingTextIndex = null;
    const newStyles = [
      'position:fixed',
      `left:${x}px`,
      `top:${y}px`,
      'background:transparent',
      'border:none',
      'padding:0',
      'margin:0',
      'z-index:2147483648',
      'display:block',
      'outline:none',
      'white-space:pre-wrap',
      'word-wrap:break-word',
      'overflow:visible',
      'min-width:10px',
      'min-height:1em',
      'pointer-events:auto',
      'caret-color:auto',
      `font-family:${state.fontFamily}`,
      `font-size:${state.fontSize}px`,
      `color:${state.color}`,
      `line-height:1.2`
    ].join(';');
    textInput.style.cssText = newStyles;
    textInput.textContent = '';
  }
  requestAnimationFrame(() => {
    textInput.focus();
    if (prefillText) {
      const range = document.createRange();
      range.selectNodeContents(textInput);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    }
  });
}

function bindEvents() {
  // 工具栏拖动
  const toolbarHeader = toolbar.querySelector('.wph-toolbar-header');
  toolbarHeader.addEventListener('mousedown', (e) => {
    if (e.target.classList.contains('wph-close')) return;
    state.isDraggingToolbar = true;
    state.toolbarOffsetX = e.clientX - toolbar.offsetLeft;
    state.toolbarOffsetY = e.clientY - toolbar.offsetTop;
    toolbar.style.transition = 'none';
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!state.isDraggingToolbar) return;
    const newX = Math.max(0, Math.min(window.innerWidth - toolbar.offsetWidth, e.clientX - state.toolbarOffsetX));
    const newY = Math.max(0, Math.min(window.innerHeight - toolbar.offsetHeight, e.clientY - state.toolbarOffsetY));
    toolbar.style.left = newX + 'px';
    toolbar.style.top = newY + 'px';
    toolbar.style.right = 'auto';
  });

  document.addEventListener('mouseup', () => {
    if (state.isDraggingToolbar) {
      state.isDraggingToolbar = false;
      toolbar.style.transition = '';
    }
  });

  toolbar.querySelectorAll('.wph-tool').forEach(btn => {
    btn.addEventListener('click', () => { selectTool(btn.dataset.tool); });
  });
  toolbar.querySelector('.wph-color').addEventListener('input', e => state.color = e.target.value);
  toolbar.querySelector('#wph-line-width').addEventListener('input', e => {
    state.lineWidth = +e.target.value;
    toolbar.querySelector('#wph-line-width-value').textContent = state.lineWidth;
  });
  toolbar.querySelector('#wph-opacity').addEventListener('input', e => {
    state.opacity = +e.target.value;
    toolbar.querySelector('#wph-opacity-value').textContent = Math.round(state.opacity * 100) + '%';
  });
  toolbar.querySelector('#wph-smooth').addEventListener('input', e => {
    state.smoothLevel = +e.target.value;
    toolbar.querySelector('#wph-smooth-value').textContent = state.smoothLevel;
  });
  toolbar.querySelector('.wph-font-size').addEventListener('input', e => {
    state.fontSize = +e.target.value;
    toolbar.querySelector('.wph-font-size + span').textContent = state.fontSize + 'px';
  });

  toolbar.querySelector('#wph-color-palette').addEventListener('click', () => {
    const panel = toolbar.querySelector('#wph-color-palette-panel');
    state.showColorPalette = !state.showColorPalette;
    panel.style.display = state.showColorPalette ? 'block' : 'none';
  });
  toolbar.querySelectorAll('.wph-color-swatch').forEach(swatch => {
    swatch.addEventListener('click', () => {
      state.color = swatch.dataset.color;
      toolbar.querySelector('.wph-color').value = state.color;
      state.showColorPalette = false;
      toolbar.querySelector('#wph-color-palette-panel').style.display = 'none';
    });
  });

  // 取色器
  toolbar.querySelector('#wph-pick-color').addEventListener('click', () => {
    state.isPickingColor = true;
    setCanvasCursor('crosshair');
    toolbar.querySelector('#wph-pick-color').classList.add('picking');
    showColorPickerTip();
  });

  toolbar.querySelectorAll('[data-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toggle;
      state[key] = !state[key];
      btn.classList.toggle('active', state[key]);
      if (key === 'gridEnabled') drawGrid();
    });
  });

  toolbar.querySelector('#wph-reset-counter').addEventListener('click', () => {
    state.counterNumber = 1;
    showCopySuccessTip(chrome.i18n.getMessage('msg_counter_reset'));
  });

  // 动作按钮
  const actionHandlers = {
    screenshot: startScreenshot,
    undo,
    redo,
    clear: clearCanvas,
    save: saveImage,
    mirrorH: mirrorSelectedH,
    mirrorV: mirrorSelectedV
  };
  toolbar.querySelectorAll('.wph-action[data-action]').forEach(btn => {
    btn.addEventListener('click', () => actionHandlers[btn.dataset.action]?.());
  });
  toolbar.querySelector('.wph-close').addEventListener('click', disable);

  // Canvas 事件
  canvas.addEventListener('pointerdown', handlePointerDown);
  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('pointerup', handlePointerUp);
  canvas.addEventListener('pointerleave', function(e) { handlePointerUp(e); clearPreview(); });
  canvas.addEventListener('mouseenter', function() { setCanvasCursor(state.tool === 'eraser' ? 'none' : state.tool === 'text' ? 'text' : state.tool === 'hand' ? 'default' : 'crosshair'); });
  canvas.addEventListener('dblclick', handleDoubleClick);
  document.addEventListener('keydown', handleKeyDown);
  window.addEventListener('resize', debounce(handleResize, 200));

  // 点击其他区域提交文字
  document.addEventListener('mousedown', (e) => {
    if (textInput.style.display === 'block' &&
        !textInput.contains(e.target) &&
        e.target !== textInput) {
      commitText();
    }
  }, true);
}

// ===== 镜像操作 =====

function mirrorGroup(axis) {
  const indices = state.selectedObjects;
  if (indices.length === 0) return;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  const centers = [];
  indices.forEach(function(idx) {
    const c = getObjectCenter(state.objects[idx]);
    centers.push(c);
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  });
  const gCx = (minX + maxX) / 2, gCy = (minY + maxY) / 2;
  indices.forEach(function(idx, i) {
    const obj = state.objects[idx];
    const c = centers[i];
    mirrorObject(obj, axis);
    if (axis === 'h') moveObjectBy(obj, 2 * (gCx - c.x), 0);
    else moveObjectBy(obj, 0, 2 * (gCy - c.y));
  });
  redrawCanvas();
  saveState();
}

function mirrorSelectedH() { mirrorGroup('h'); }

function mirrorSelectedV() { mirrorGroup('v'); }

// ===== 历史管理 =====

function saveState() {
  const snapshot = structuredClone(state.objects);
  state.history = state.history.slice(0, state.historyIndex + 1);
  state.history.push(snapshot);
  if (state.history.length > state.maxHistory) state.history.shift();
  else state.historyIndex++;
}

function undo() {
  if (state.historyIndex > 0) {
    state.historyIndex--;
    state.objects = structuredClone(state.history[state.historyIndex]);
    state.selectedObjects = [];
    redrawCanvas();
  }
}

function redo() {
  if (state.historyIndex < state.history.length - 1) {
    state.historyIndex++;
    state.objects = structuredClone(state.history[state.historyIndex]);
    state.selectedObjects = [];
    redrawCanvas();
  }
}

function clearCanvas() {
  state.objects = [];
  state.selectedObjects = [];
  redrawCanvas();
  saveState();
}

// ===== 保存图片 =====

function saveImage() {
  const uiElements = [
    canvas, toolbar, overlay,
    document.getElementById('wph-grid-canvas'),
    document.getElementById('wph-screenshot-overlay'),
    document.getElementById('wph-screenshot-tip'),
    textInput
  ].filter(Boolean);

  const prevDisplays = uiElements.map(el => el.style.display);
  uiElements.forEach(el => el.style.display = 'none');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      chrome.runtime.sendMessage({ action: 'captureScreenshot' }, function(response) {
        uiElements.forEach((el, i) => el.style.display = prevDisplays[i]);

        if (response && response.success) {
          const img = new Image();
          img.onload = function() {
            const temp = document.createElement('canvas');
            temp.width = canvas.width;
            temp.height = canvas.height;
            const tCtx = temp.getContext('2d');
            tCtx.drawImage(img, 0, 0);
            tCtx.drawImage(canvas, 0, 0);
            const link = document.createElement('a');
            link.download = `paint-${Date.now()}.png`;
            link.href = temp.toDataURL('image/png');
            link.click();
            showCopySuccessTip(chrome.i18n.getMessage('msg_saved_with_web_content'));
          };
          img.src = response.dataUrl;
        } else {
          const temp = document.createElement('canvas');
          temp.width = canvas.width;
          temp.height = canvas.height;
          const tCtx = temp.getContext('2d');
          tCtx.drawImage(canvas, 0, 0);
          const link = document.createElement('a');
          link.download = `paint-${Date.now()}.png`;
          link.href = temp.toDataURL('image/png');
          link.click();
        }
      });
    });
  });
}

// ===== 窗口缩放 =====

function handleResize() {
  setCanvasSize(canvas);
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  setCanvasSize(previewCanvas);
  previewCtx.scale(window.devicePixelRatio, window.devicePixelRatio);
  if (state.gridEnabled) drawGrid();
  redrawCanvas();
}

// ===== 取色器 =====

function showColorPickerTip() {
  hideColorPickerTip();
  const tip = document.createElement('div');
  tip.id = 'wph-picker-tip';
  tip.textContent = chrome.i18n.getMessage('tip_color_picker');
  tip.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.85);
    color: white;
    padding: 10px 20px;
    border-radius: 6px;
    font-size: 14px;
    z-index: 2147483650;
    pointer-events: none;
  `;
  document.body.appendChild(tip);
}

function hideColorPickerTip() {
  const tip = document.getElementById('wph-picker-tip');
  if (tip) tip.remove();
  toolbar?.querySelector('#wph-pick-color')?.classList.remove('picking');
}

function pickColorAt(x, y) {
  chrome.runtime.sendMessage({ action: 'captureScreenshot' }, function(response) {
    if (!response || !response.success) {
      state.isPickingColor = false;
      hideColorPickerTip();
      updateCursor();
      return;
    }

    const img = new Image();
    img.onload = function() {
      const tempCanvas = document.createElement('canvas');
      const dpr = window.devicePixelRatio || 1;
      tempCanvas.width = window.innerWidth * dpr;
      tempCanvas.height = window.innerHeight * dpr;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.drawImage(img, 0, 0);

      try {
        const pixel = tempCtx.getImageData(x * dpr, y * dpr, 1, 1).data;
        const hex = '#' + [pixel[0], pixel[1], pixel[2]].map(v => v.toString(16).padStart(2, '0')).join('');
        state.color = hex;
        toolbar.querySelector('.wph-color').value = hex;
        showCopySuccessTip(chrome.i18n.getMessage('msg_color_picked', [hex]));
      } catch (e) { /* ignore */ }

      state.isPickingColor = false;
      hideColorPickerTip();
      updateCursor();
    };
    img.src = response.dataUrl;
  });
}

// ===== 计数圆圈 =====

function addCounterCircle(x, y) {
  const radius = Math.max(15, state.lineWidth * 3);
  state.objects.push({
    type: 'counter', x: x, y: y, radius: radius,
    number: state.counterNumber, color: state.color,
    lineWidth: state.lineWidth, opacity: state.opacity
  });
  state.counterNumber++;
  redrawCanvas();
  saveState();
  showCopySuccessTip(chrome.i18n.getMessage('msg_counter_value', [String(state.counterNumber - 1)]));
}

// ===== 截图功能 =====

function startScreenshot() {
  state.isScreenshotMode = true;

  let screenshotOverlay = document.getElementById('wph-screenshot-overlay');
  if (!screenshotOverlay) {
    screenshotOverlay = document.createElement('div');
    screenshotOverlay.id = 'wph-screenshot-overlay';
    document.body.appendChild(screenshotOverlay);
  }
  screenshotOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: transparent;
    z-index: 2147483647;
    cursor: crosshair;
    pointer-events: auto;
  `;

  let flameshotOverlay = document.getElementById('wph-flameshot-overlay');
  if (!flameshotOverlay) {
    flameshotOverlay = document.createElement('canvas');
    flameshotOverlay.id = 'wph-flameshot-overlay';
    document.body.appendChild(flameshotOverlay);
  }
  flameshotOverlay.width = window.innerWidth * window.devicePixelRatio;
  flameshotOverlay.height = window.innerHeight * window.devicePixelRatio;
  flameshotOverlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    z-index: 2147483648;
    pointer-events: none;
  `;
  _screenshotCanvas = flameshotOverlay;
  _screenshotCtx = flameshotOverlay.getContext('2d');
  _screenshotCtx.scale(window.devicePixelRatio, window.devicePixelRatio);

  showScreenshotTip();

  screenshotOverlay.onmousedown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.screenshotStartX = e.clientX;
    state.screenshotStartY = e.clientY;
    state.screenshotEndX = e.clientX;
    state.screenshotEndY = e.clientY;
    state.isDrawing = true;
  };

  screenshotOverlay.onmousemove = (e) => {
    e.stopPropagation();
    if (state.isScreenshotMode && state.isDrawing) {
      state.screenshotEndX = e.clientX;
      state.screenshotEndY = e.clientY;
      drawScreenshotOverlay();
    }
  };

  screenshotOverlay.onmouseup = (e) => {
    e.stopPropagation();
    if (state.isScreenshotMode && state.isDrawing) {
      state.isDrawing = false;
      state.screenshotEndX = e.clientX;
      state.screenshotEndY = e.clientY;
      captureSelectedArea();
    }
  };
}

function showScreenshotTip() {
  if (!document.getElementById('wph-screenshot-tip')) {
    const tip = document.createElement('div');
    tip.id = 'wph-screenshot-tip';
    tip.textContent = chrome.i18n.getMessage('tip_screenshot');
    tip.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(0, 0, 0, 0.8);
      color: white;
      padding: 10px 20px;
      border-radius: 5px;
      font-size: 14px;
      z-index: 2147483649;
      pointer-events: none;
    `;
    document.body.appendChild(tip);
  }
}

function hideScreenshotTip() {
  const tip = document.getElementById('wph-screenshot-tip');
  if (tip) tip.remove();
}

function captureSelectedArea() {
  const x = Math.min(state.screenshotStartX, state.screenshotEndX);
  const y = Math.min(state.screenshotStartY, state.screenshotEndY);
  const width = Math.abs(state.screenshotEndX - state.screenshotStartX);
  const height = Math.abs(state.screenshotEndY - state.screenshotStartY);

  if (width < 10 || height < 10) {
    exitScreenshotMode();
    return;
  }

  const uiElements = [
    canvas, toolbar, overlay,
    document.getElementById('wph-grid-canvas'),
    document.getElementById('wph-screenshot-overlay'),
    document.getElementById('wph-screenshot-tip'),
    textInput
  ].filter(Boolean);
  const prevDisplays = uiElements.map(el => el.style.display);

  uiElements.forEach(el => el.style.display = 'none');

  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      chrome.runtime.sendMessage({ action: 'captureScreenshot' }, function(response) {
        uiElements.forEach((el, i) => el.style.display = prevDisplays[i]);

        if (!response || !response.success) {
          const failErr = response ? response.error : chrome.i18n.getMessage('msg_unknown_error');
          showCopySuccessTip(chrome.i18n.getMessage('msg_screenshot_failed', [failErr]));
          exitScreenshotMode();
          return;
        }

        const img = new Image();
        img.onload = function() {
          const dpr = window.devicePixelRatio || 1;
          const temp = document.createElement('canvas');
          temp.width = width * dpr;
          temp.height = height * dpr;
          const tCtx = temp.getContext('2d');

          tCtx.drawImage(img, x * dpr, y * dpr, width * dpr, height * dpr, 0, 0, width, height);
          tCtx.drawImage(canvas, x * dpr, y * dpr, width * dpr, height * dpr, 0, 0, width, height);

          const dataUrl = temp.toDataURL('image/png');

          const link = document.createElement('a');
          link.download = `paint-${Date.now()}.png`;
          link.href = dataUrl;
          link.click();

          try {
            fetch(dataUrl)
              .then(res => res.blob())
              .then(blob => {
                return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
              })
              .then(() => {
                showCopySuccessTip(chrome.i18n.getMessage('msg_saved_and_copied'));
                exitScreenshotMode();
              })
              .catch(() => {
                showCopySuccessTip(chrome.i18n.getMessage('msg_saved_clipboard_failed'));
                exitScreenshotMode();
              });
          } catch (e) {
            showCopySuccessTip(chrome.i18n.getMessage('msg_saved_clipboard_failed'));
            exitScreenshotMode();
          }
        };
        img.onerror = function() {
          showCopySuccessTip(chrome.i18n.getMessage('msg_screenshot_process_failed'));
          exitScreenshotMode();
        };
        img.src = response.dataUrl;
      });
    });
  });
}

function showCopySuccessTip(message = chrome.i18n.getMessage('msg_copied')) {
  const tip = document.createElement('div');
  tip.textContent = '✓ ' + message;
  tip.style.cssText = `
    position: fixed;
    top: 20px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(46, 204, 113, 0.9);
    color: white;
    padding: 12px 24px;
    border-radius: 5px;
    font-size: 14px;
    font-weight: bold;
    z-index: 2147483649;
    pointer-events: none;
    animation: fadeOut 2s forwards;
  `;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes fadeOut {
      0% { opacity: 1; transform: translateX(-50%) translateY(0); }
      70% { opacity: 1; transform: translateX(-50%) translateY(0); }
      100% { opacity: 0; transform: translateX(-50%) translateY(-20px); }
    }
  `;
  document.head.appendChild(style);
  document.body.appendChild(tip);

  setTimeout(() => {
    tip.remove();
    style.remove();
  }, 2000);
}

function exitScreenshotMode() {
  state.isScreenshotMode = false;
  state.isDrawing = false;

  const screenshotOverlay = document.getElementById('wph-screenshot-overlay');
  if (screenshotOverlay) {
    screenshotOverlay.onmousedown = null;
    screenshotOverlay.onmousemove = null;
    screenshotOverlay.onmouseup = null;
    screenshotOverlay.remove();
  }

  const selOverlay = document.getElementById('wph-flameshot-overlay');
  if (selOverlay) {
    const fCtx = selOverlay.getContext('2d');
    if (fCtx) fCtx.clearRect(0, 0, selOverlay.width, selOverlay.height);
    selOverlay.remove();
  }

  _screenshotCanvas = null;
  _screenshotCtx = null;

  hideScreenshotTip();
  if (previewCanvas) previewCanvas.style.display = 'none';
  updateCursor();

  if (state.enabled) {
    canvas.style.display = 'block';
    toolbar.style.display = 'block';
  }
}

// ===== 状态切换 =====

function enable() {
  if (!canvas || !toolbar) init();
  canvas.style.display = 'block';
  toolbar.style.display = 'block';
  overlay.style.display = 'block';
  state.enabled = true;
  updateCursor();
  if (state.gridEnabled) drawGrid();
  redrawCanvas();
}

function disable() {
  if (!canvas) return;
  canvas.style.display = 'none';
  toolbar.style.display = 'none';
  overlay.style.display = 'none';
  previewCanvas.style.display = 'none';
  textInput.style.display = 'none';
  state.enabled = false;
}

function toggle() {
  state.enabled ? disable() : enable();
}

// ===== 初始化 =====

function updatePressureIndicator(active) {
  const indicator = toolbar?.querySelector('.wph-pressure-indicator');
  if (!indicator) return;
  if (active) {
    if (!indicator.querySelector('.wph-pressure-dot')) {
      const dot = document.createElement('span');
      dot.className = 'wph-pressure-dot';
      indicator.insertBefore(dot, indicator.querySelector('.wph-pressure-text'));
    }
    indicator.classList.add('active');
  } else {
    indicator.classList.remove('active');
    const dot = indicator.querySelector('.wph-pressure-dot');
    if (dot) dot.remove();
  }
}

function init() {
  if (canvas && toolbar && overlay) return;
  createOverlay();
  createCanvas();
  createPreview();
  createToolbar();
  createTextInput();
  bindEvents();
  saveState();
}
