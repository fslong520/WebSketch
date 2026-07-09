/**
 * WebSketch - Tool Interaction
 * 工具交互：指针事件、键盘快捷键、工具选择、光标管理
 */
'use strict';

function handleDoubleClick(e) {
  if (!state.enabled) return;
  if (state.isScreenshotMode) return;
  if (state.isPickingColor) return;
  if (textInput.style.display === 'block') {
    textInput.textContent = '';
    textInput.style.display = 'none';
  }
  const hitIndex = hitTest(e.clientX, e.clientY);
  if (hitIndex !== -1 && state.objects[hitIndex].type === 'text') {
    const obj = state.objects[hitIndex];
    showTextInput(obj.x, obj.y, obj.text, hitIndex);
  }
}

function handlePointerDown(e) {
  // 取色器模式
  if (state.isPickingColor) {
    pickColorAt(e.clientX, e.clientY);
    return;
  }

  // 截图模式
  if (state.isScreenshotMode) {
    state.screenshotStartX = e.clientX;
    state.screenshotStartY = e.clientY;
    state.screenshotEndX = e.clientX;
    state.screenshotEndY = e.clientY;
    state.isDrawing = true;
    return;
  }

  if (!textInput || textInput.style.display === 'block') return;

  if (state.tool === 'text') {
    e.preventDefault();
    showTextInput(e.clientX, e.clientY);
    return;
  }

  // 计数圆圈
  if (state.tool === 'counter') {
    addCounterCircle(e.clientX, e.clientY);
    return;
  }

  // 框选
  if (state.tool === 'select') {
    state.isMarqueeSelecting = true;
    state.marqueeStartX = e.clientX;
    state.marqueeStartY = e.clientY;
    state.marqueeEndX = e.clientX;
    state.marqueeEndY = e.clientY;
    previewCanvas.style.display = 'block';
    return;
  }

  // 手形工具 - 选择/拖拽/旋转
  if (state.tool === 'hand') {
    if (state.selectedObjects.length > 0) {
      const primaryIdx = state.selectedObjects[state.selectedObjects.length - 1];
      const selObj = state.objects[primaryIdx];
      const sb = getObjectBounds(selObj);
      if (sb) {
        const hx = sb.x + sb.width / 2;
        const hy = sb.y - 12;
        if (Math.sqrt((e.clientX - hx) ** 2 + (e.clientY - hy) ** 2) < 14) {
          state.isDragging = true;
          state.isRotating = true;
          state.rotationAngle = 0;
          state.lastMouseX = e.clientX;
          state.rotationStartX = e.clientX;
          initGroupRotationState(e);
          setCanvasCursor('default');
          return;
        }
      }
    }

    const hitIndex = hitTest(e.clientX, e.clientY);
    if (hitIndex !== -1) {
      if (!state.selectedObjects.includes(hitIndex)) {
        state.selectedObjects = [hitIndex];
      }
      state.isDragging = true;

      state._dragOffsets = {};
      state.selectedObjects.forEach(function(idx) {
        const o = state.objects[idx];
        if (o.type === 'rect' || o.type === 'text' || o.type === 'circle' || o.type === 'counter') {
          state._dragOffsets[idx] = { ox: e.clientX - o.x, oy: e.clientY - o.y };
        } else if (o.type === 'coord-grid') {
          state._dragOffsets[idx] = { ox: e.clientX - o.originX, oy: e.clientY - o.originY };
        } else if (o.type === 'freehand' || o.type === 'eraser') {
          if (!o.bbox) computeBbox(o);
          state._dragOffsets[idx] = { type: 'bbox', ox: e.clientX - o.bbox.minX, oy: e.clientY - o.bbox.minY };
        } else if (o.type === 'line' || o.type === 'arrow') {
          state._dragOffsets[idx] = { type: 'line', ox1: e.clientX - o.x1, oy1: e.clientY - o.y1, ox2: e.clientX - o.x2, oy2: e.clientY - o.y2 };
        }
      });

      const primaryObj = state.objects[hitIndex];
      state.isRotating = false;
      state.rotationAngle = primaryObj.rotation || 0;
      state.rotationStartX = e.clientX;
      state.lastMouseX = e.clientX;

      redrawCanvas();
      setCanvasCursor('default');
    } else {
      state.selectedObjects = [];
      setCanvasCursor('default');
      redrawCanvas();
    }
    return;
  }

  state.isDrawing = true;
  const startSnapped = snapToPoint(e.clientX, e.clientY);
  state.startX = startSnapped.x;
  state.startY = startSnapped.y;
  if (state.tool === 'brush' || state.tool === 'eraser') {
    state._smoothLastX = undefined;
    const newPathObj = {
      type: state.tool === 'brush' ? 'freehand' : 'eraser',
      points: [{x: e.clientX, y: e.clientY}],
      color: state.color,
      lineWidth: state.tool === 'eraser' ? state.lineWidth * 3 : state.lineWidth,
      opacity: state.opacity
    };
    state.objects.push(newPathObj);
    if (e.pointerType === 'pen' && !state.penDetected) {
      state.penDetected = true;
      updatePressureIndicator(true);
    }
  }
  if (['rect', 'circle', 'line', 'arrow', 'coord-grid'].includes(state.tool)) {
    previewCanvas.style.display = 'block';
  }
}

function handlePointerMove(e) {
  // 截图模式
  if (state.isScreenshotMode && state.isDrawing) {
    state.screenshotEndX = e.clientX;
    state.screenshotEndY = e.clientY;
    drawScreenshotOverlay();
    return;
  }

  // 橡皮擦轮廓
  if (state.tool === 'eraser') {
    if (previewCanvas.style.display !== 'block') previewCanvas.style.display = 'block';
    updateEraserCursor(e.clientX, e.clientY);
  }

  // 框选预览
  if (state.tool === 'select' && state.isMarqueeSelecting) {
    state.marqueeEndX = e.clientX;
    state.marqueeEndY = e.clientY;
    clearPreview();
    const mx = state.marqueeStartX, my = state.marqueeStartY;
    const ex = state.marqueeEndX, ey = state.marqueeEndY;
    const x = Math.min(mx, ex), y = Math.min(my, ey);
    const w = Math.abs(ex - mx), h = Math.abs(ey - my);
    if (w < 2 || h < 2) return;
    previewCtx.save();
    previewCtx.strokeStyle = '#0066ff';
    previewCtx.lineWidth = 1.5;
    previewCtx.setLineDash([5, 5]);
    previewCtx.strokeRect(x, y, w, h);
    previewCtx.setLineDash([]);
    previewCtx.fillStyle = 'rgba(0, 102, 255, 0.06)';
    previewCtx.fillRect(x, y, w, h);
    previewCtx.restore();
    return;
  }

  // 手形工具 - 拖拽或旋转
  if (state.tool === 'hand' && state.isDragging && state.selectedObjects.length > 0) {
    if (e.shiftKey && !state.isRotating) {
      state.isRotating = true;
      state.lastMouseX = e.clientX;
      state.rotationAngle = 0;
      initGroupRotationState(e);
    }

    if (state.isRotating) {
      const dx = e.clientX - state.lastMouseX;
      const rotationDelta = dx * 0.5;
      state.rotationAngle += rotationDelta;
      state.lastMouseX = e.clientX;

      const gc = state._groupCenter;
      const cx = gc.x, cy = gc.y;
      const angleRad = state.rotationAngle * Math.PI / 180;
      const cosA = Math.cos(angleRad), sinA = Math.sin(angleRad);

      state.selectedObjects.forEach(function(idx) {
        const obj = state.objects[idx];
        const init = state._rotateInitStates[idx];
        if (!init) return;

        obj.rotation = (init.rot || 0) + state.rotationAngle;

        const type = obj.type;
        const p = init.pos;
        let icx, icy;

        if (type === 'rect') {
          icx = p.x + p.w / 2; icy = p.y + p.h / 2;
        } else if (type === 'circle' || type === 'text' || type === 'counter') {
          icx = p.x; icy = p.y;
        } else if (type === 'line' || type === 'arrow') {
          icx = (p.x1 + p.x2) / 2; icy = (p.y1 + p.y2) / 2;
        } else if (type === 'coord-grid') {
          icx = p.ox; icy = p.oy;
        } else if (type === 'freehand' || type === 'eraser') {
          icx = 0; icy = 0;
          p.points.forEach(function(pp) { icx += pp.x; icy += pp.y; });
          icx /= p.points.length; icy /= p.points.length;
        } else { return; }

        const ncx = cx + (icx - cx) * cosA - (icy - cy) * sinA;
        const ncy = cy + (icx - cx) * sinA + (icy - cy) * cosA;

        if (type === 'rect') {
          obj.x = ncx - obj.width / 2;
          obj.y = ncy - obj.height / 2;
        } else if (type === 'circle' || type === 'text' || type === 'counter') {
          obj.x = ncx; obj.y = ncy;
        } else if (type === 'line' || type === 'arrow') {
          obj.x1 = ncx + (p.x1 - icx) * cosA - (p.y1 - icy) * sinA;
          obj.y1 = ncy + (p.x1 - icx) * sinA + (p.y1 - icy) * cosA;
          obj.x2 = ncx + (p.x2 - icx) * cosA - (p.y2 - icy) * sinA;
          obj.y2 = ncy + (p.x2 - icx) * sinA + (p.y2 - icy) * cosA;
        } else if (type === 'coord-grid') {
          obj.originX = ncx; obj.originY = ncy;
        } else if (type === 'freehand' || type === 'eraser') {
          p.points.forEach(function(pp, i) {
            obj.points[i].x = cx + (pp.x - cx) * cosA - (pp.y - cy) * sinA;
            obj.points[i].y = cy + (pp.x - cx) * sinA + (pp.y - cy) * cosA;
          });
          computeBbox(obj);
        }
      });
      redrawCanvas();
      return;
    }

    // 普通拖拽
    state.selectedObjects.forEach(function(idx) {
      const obj = state.objects[idx];
      const off = state._dragOffsets[idx];
      if (!off) return;
      if (off.type === 'bbox') {
        const dx = e.clientX - off.ox - obj.bbox.minX;
        const dy = e.clientY - off.oy - obj.bbox.minY;
        obj.points.forEach(function(p) { p.x += dx; p.y += dy; });
        obj.bbox.minX += dx; obj.bbox.minY += dy;
        obj.bbox.maxX += dx; obj.bbox.maxY += dy;
      } else if (off.type === 'line') {
        obj.x1 = e.clientX - off.ox1; obj.y1 = e.clientY - off.oy1;
        obj.x2 = e.clientX - off.ox2; obj.y2 = e.clientY - off.oy2;
      } else if (obj.type === 'coord-grid') {
        obj.originX = e.clientX - off.ox; obj.originY = e.clientY - off.oy;
      } else {
        obj.x = e.clientX - off.ox; obj.y = e.clientY - off.oy;
      }
    });
    setCanvasCursor('default');
    redrawCanvas();
    return;
  }

  if (!state.isDrawing) return;
  if (state.tool === 'brush' || state.tool === 'eraser') {
    const lastObj = state.objects[state.objects.length - 1];
    if (lastObj && (lastObj.type === 'freehand' || lastObj.type === 'eraser')) {
      const p = smoothPoint(e.clientX, e.clientY);
      lastObj.points.push({x: p.x, y: p.y});
      const pts = lastObj.points;
      if (pts.length >= 2) {
        const a = pts[pts.length - 2];
        const b = pts[pts.length - 1];
        ctx.save();
        if (lastObj.rotation) {
          const bbox = lastObj.bbox;
          if (bbox) {
            const cx = (bbox.minX + bbox.maxX) / 2;
            const cy = (bbox.minY + bbox.maxY) / 2;
            ctx.translate(cx, cy);
            ctx.rotate(lastObj.rotation * Math.PI / 180);
            ctx.translate(-cx, -cy);
          }
        }
        ctx.globalAlpha = lastObj.opacity !== undefined ? lastObj.opacity : 1;
        ctx.strokeStyle = lastObj.color;
        ctx.lineWidth = lastObj.lineWidth || 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (lastObj.type === 'eraser') {
          ctx.globalCompositeOperation = 'destination-out';
        }
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (['rect', 'circle', 'line', 'arrow', 'coord-grid'].includes(state.tool)) {
    drawPreviewShape(e.clientX, e.clientY, e.shiftKey);
  }
}

function handlePointerUp(e) {
  // 截图模式 - 完成选区
  if (state.isScreenshotMode && state.isDrawing) {
    state.isDrawing = false;
    captureSelectedArea();
    return;
  }

  // 手形工具 - 结束拖拽/旋转
  if (state.tool === 'hand' && state.isDragging) {
    state.isDragging = false;
    state.isRotating = false;
    setCanvasCursor('default');
    state.selectedObjects.forEach(function(idx) {
      snapDraggedObject(state.objects[idx]);
    });
    if (state.selectedObjects.length > 0) {
      redrawCanvas();
      saveState();
    }
    return;
  }

  // 框选完成 - 自动切手形
  if (state.tool === 'select' && state.isMarqueeSelecting) {
    state.isMarqueeSelecting = false;
    previewCanvas.style.display = 'none';
    clearPreview();
    const x = Math.min(state.marqueeStartX, state.marqueeEndX);
    const y = Math.min(state.marqueeStartY, state.marqueeEndY);
    const w = Math.abs(state.marqueeEndX - state.marqueeStartX);
    const h = Math.abs(state.marqueeEndY - state.marqueeStartY);
    if (w > 5 && h > 5) {
      state.selectedObjects = marqueeHitTest(x, y, w, h);
      redrawCanvas();
    } else {
      state.selectedObjects = [];
      redrawCanvas();
    }
    selectTool('hand');
    return;
  }

  if (!state.isDrawing) return;
  state.isDrawing = false;
  previewCanvas.style.display = 'none';
  clearPreview();

  let ex = e.clientX, ey = e.clientY;

  const constrained = constrainShape(state.startX, state.startY, ex, ey, e.shiftKey);
  ex = constrained.ex;
  ey = constrained.ey;

  const snapped = snapToPoint(ex, ey);
  if (snapped.snapped) {
    ex = snapped.x;
    ey = snapped.y;
  }

  if (state.tool === 'rect') {
    state.objects.push({
      type: 'rect', x: state.startX, y: state.startY,
      width: ex - state.startX, height: ey - state.startY,
      color: state.color, lineWidth: state.lineWidth, opacity: state.opacity,
      fillEnabled: state.fillEnabled, dashEnabled: state.dashEnabled
    });
    redrawCanvas();
  } else if (state.tool === 'circle') {
    const rx = Math.max(Math.abs(ex - state.startX) / 2, 1);
    const ry = Math.max(Math.abs(ey - state.startY) / 2, 1);
    state.objects.push({
      type: 'circle', x: (state.startX + ex) / 2, y: (state.startY + ey) / 2,
      radiusX: rx, radiusY: ry,
      color: state.color, lineWidth: state.lineWidth, opacity: state.opacity,
      fillEnabled: state.fillEnabled, dashEnabled: state.dashEnabled
    });
    redrawCanvas();
  } else if (state.tool === 'line') {
    state.objects.push({
      type: 'line', x1: state.startX, y1: state.startY, x2: ex, y2: ey,
      color: state.color, lineWidth: state.lineWidth, opacity: state.opacity,
      dashEnabled: state.dashEnabled
    });
    redrawCanvas();
  } else if (state.tool === 'arrow') {
    state.objects.push({
      type: 'arrow', x1: state.startX, y1: state.startY, x2: ex, y2: ey,
      color: state.color, lineWidth: state.lineWidth, opacity: state.opacity,
      dashEnabled: state.dashEnabled
    });
    redrawCanvas();
  } else if (state.tool === 'coord-grid') {
    state.objects.push({
      type: 'coord-grid', originX: state.startX, originY: state.startY,
      axisLengthX: ex - state.startX, axisLengthY: ey - state.startY,
      tickSpacing: 50, tickLength: 6, showGridLines: false,
      color: state.color, lineWidth: Math.max(1, state.lineWidth), opacity: state.opacity,
      labelX: 'x', labelY: 'y'
    });
    redrawCanvas();
  } else if (state.tool === 'brush' || state.tool === 'eraser') {
    redrawCanvas();
  }

  saveState();
}

function handleKeyDown(e) {
  // 取色器 ESC
  if (state.isPickingColor && e.key === 'Escape') {
    e.preventDefault();
    state.isPickingColor = false;
    hideColorPickerTip();
    updateCursor();
    return;
  }

  // 截图 ESC
  if (state.isScreenshotMode && e.key === 'Escape') {
    e.preventDefault();
    exitScreenshotMode();
    return;
  }

  if (!state.enabled) return;
  if (isEditableTarget(e.target)) return;
  const key = e.key.toLowerCase();
  if (e.ctrlKey && key === 'z') { e.preventDefault(); undo(); return; }
  if (e.ctrlKey && key === 'y') { e.preventDefault(); redo(); return; }
  if (e.ctrlKey || e.metaKey || e.altKey) return;

  if (key === 'b') selectTool('brush');
  else if (key === 'e') selectTool('eraser');
  else if (key === 't') selectTool('text');
  else if (key === 'h') selectTool('hand');
  else if (key === 'r') selectTool('rect');
  else if (key === 'c') selectTool('circle');
  else if (key === 'l') selectTool('line');
  else if (key === 'a') selectTool('arrow');
  else if (key === 'n') selectTool('counter');
  else if (key === 'v') selectTool('select');
  else if (key === 'x') selectTool('coord-grid');
  else if (key === 's') startScreenshot();
  else if (key === 'g') {
    state.gridEnabled = !state.gridEnabled;
    toolbar.querySelector('#wph-grid-btn')?.classList.toggle('active', state.gridEnabled);
    drawGrid();
  } else if (key === 'p') {
    state.isPickingColor = true;
    setCanvasCursor('crosshair');
    toolbar.querySelector('#wph-pick-color')?.classList.add('picking');
    showColorPickerTip();
  } else if (key === 'enter' && state.selectedObjects.length > 0 &&
             state.objects[state.selectedObjects[0]].type === 'text') {
    e.preventDefault();
    const idx = state.selectedObjects[0];
    const obj = state.objects[idx];
    showTextInput(obj.x, obj.y, obj.text, idx);
  } else if (key === 'delete' || key === 'backspace') {
    if (state.selectedObjects.length > 0 && document.activeElement !== textInput) {
      e.preventDefault();
      const sorted = [...state.selectedObjects].sort(function(a, b) { return b - a; });
      sorted.forEach(function(idx) { state.objects.splice(idx, 1); });
      state.selectedObjects = [];
      redrawCanvas();
      saveState();
    }
  } else if (key === '[' && state.selectedObjects.length > 0) {
    state.selectedObjects.forEach(function(idx) {
      state.objects[idx].rotation = (state.objects[idx].rotation || 0) - 15;
    });
    redrawCanvas();
    saveState();
  } else if (key === ']' && state.selectedObjects.length > 0) {
    state.selectedObjects.forEach(function(idx) {
      state.objects[idx].rotation = (state.objects[idx].rotation || 0) + 15;
    });
    redrawCanvas();
    saveState();
  }
}

function selectTool(tool) {
  const prevTool = state.tool;
  state.tool = tool;
  clearPreview();
  syncToolbarState();
  updateCursor();
  if (prevTool === 'eraser' || prevTool === 'select') previewCanvas.style.display = 'none';
  if (tool === 'eraser') previewCanvas.style.display = 'block';
}

function syncToolbarState() {
  if (!toolbar) return;
  toolbar.querySelectorAll('.wph-tool').forEach(b => b.classList.toggle('active', b.dataset.tool === state.tool));
  toolbar.querySelector('.wph-font-group').style.display = state.tool === 'text' ? 'grid' : 'none';
  toolbar.querySelectorAll('[data-toggle]').forEach(btn => {
    btn.classList.toggle('active', Boolean(state[btn.dataset.toggle]));
  });
}

function setCanvasCursor(v) {
  if (!canvas) return;
  canvas.style.cursor = v;
}

function updateCursor() {
  if (!canvas) return;
  setCanvasCursor(state.tool === 'eraser' ? 'none' :
                  state.tool === 'text' ? 'text' :
                  state.tool === 'hand' ? 'default' :
                  'crosshair');
}

function isEditableTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return target.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}
