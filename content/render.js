/**
 * WebSketch - Rendering
 * 所有绘制函数
 */
'use strict';

function setCanvasSize(c) {
  c.width = window.innerWidth * window.devicePixelRatio;
  c.height = window.innerHeight * window.devicePixelRatio;
}

function clearPreview() {
  if (previewCtx) previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
}

function updateEraserCursor(x, y) {
  clearPreview();
  if (!previewCtx || state.tool !== 'eraser') return;
  const radius = (state.lineWidth * 3) / 2;
  previewCtx.save();
  previewCtx.strokeStyle = 'rgba(0,0,0,0.5)';
  previewCtx.lineWidth = 1.5;
  previewCtx.setLineDash([4, 4]);
  previewCtx.beginPath();
  previewCtx.arc(x, y, radius, 0, Math.PI * 2);
  previewCtx.stroke();
  previewCtx.setLineDash([]);
  previewCtx.beginPath();
  previewCtx.moveTo(x - radius * 0.5, y);
  previewCtx.lineTo(x + radius * 0.5, y);
  previewCtx.moveTo(x, y - radius * 0.5);
  previewCtx.lineTo(x, y + radius * 0.5);
  previewCtx.stroke();
  previewCtx.restore();
}

function drawSnapIndicator(x, y) {
  if (!previewCtx) return;
  previewCtx.save();
  previewCtx.strokeStyle = '#0066ff';
  previewCtx.lineWidth = 1.5;
  previewCtx.setLineDash([]);
  const size = 6;
  previewCtx.beginPath();
  previewCtx.moveTo(x - size, y);
  previewCtx.lineTo(x + size, y);
  previewCtx.moveTo(x, y - size);
  previewCtx.lineTo(x, y + size);
  previewCtx.stroke();
  previewCtx.restore();
}

function drawPreviewShape(ex, ey, shiftKey) {
  clearPreview();

  const constrained = constrainShape(state.startX, state.startY, ex, ey, shiftKey);
  ex = constrained.ex;
  ey = constrained.ey;

  const snapped = snapToPoint(ex, ey);
  if (snapped.snapped) {
    ex = snapped.x;
    ey = snapped.y;
  }

  previewCtx.strokeStyle = state.color;
  previewCtx.lineWidth = state.lineWidth;
  previewCtx.globalAlpha = state.opacity;

  if (state.dashEnabled) {
    previewCtx.setLineDash([10, 5]);
  } else {
    previewCtx.setLineDash([6, 4]);
  }

  const sx = state.startX, sy = state.startY;
  if (state.tool === 'rect') {
    previewCtx.strokeRect(sx, sy, ex - sx, ey - sy);
  } else if (state.tool === 'circle') {
    const rx = Math.max(Math.abs(ex - sx) / 2, 1);
    const ry = Math.max(Math.abs(ey - sy) / 2, 1);
    previewCtx.beginPath();
    previewCtx.ellipse((sx + ex) / 2, (sy + ey) / 2, rx, ry, 0, 0, Math.PI * 2);
    previewCtx.stroke();
  } else if (state.tool === 'line') {
    previewCtx.beginPath(); previewCtx.moveTo(sx, sy); previewCtx.lineTo(ex, ey); previewCtx.stroke();
  } else if (state.tool === 'arrow') {
    previewCtx.beginPath(); previewCtx.moveTo(sx, sy); previewCtx.lineTo(ex, ey); previewCtx.stroke();
    const a = Math.atan2(ey - sy, ex - sx), hl = Math.max(12, state.lineWidth * 4);
    previewCtx.beginPath();
    previewCtx.moveTo(ex, ey);
    previewCtx.lineTo(ex - hl * Math.cos(a - 0.5), ey - hl * Math.sin(a - 0.5));
    previewCtx.moveTo(ex, ey);
    previewCtx.lineTo(ex - hl * Math.cos(a + 0.5), ey - hl * Math.sin(a + 0.5));
    previewCtx.stroke();
  } else if (state.tool === 'coord-grid') {
    const previewObj = {
      type: 'coord-grid',
      originX: sx, originY: sy,
      axisLengthX: ex - sx, axisLengthY: ey - sy,
      tickSpacing: 50, tickLength: 6,
      showGridLines: false,
      color: '#888', lineWidth: 1,
      opacity: state.opacity,
      labelX: 'x', labelY: 'y'
    };
    drawCoordGridOnCanvas(previewCtx, previewObj, true);
  }
  previewCtx.setLineDash([]);
  previewCtx.globalAlpha = 1;

  if (snapped.snapped) drawSnapIndicator(ex, ey);
  const startSnapped = snapToPoint(state.startX, state.startY);
  if (startSnapped.snapped && (Math.abs(startSnapped.x - state.startX) > 0.1 || Math.abs(startSnapped.y - state.startY) > 0.1)) {
    drawSnapIndicator(state.startX, state.startY);
  }
}

function drawCoordGridOnCanvas(drawCtx, obj, isPreview) {
  drawCtx.save();
  if (obj.rotation) {
    drawCtx.translate(obj.originX, obj.originY);
    drawCtx.rotate(obj.rotation * Math.PI / 180);
    drawCtx.translate(-obj.originX, -obj.originY);
  }

  const ox = obj.originX, oy = obj.originY;
  const absX = Math.abs(obj.axisLengthX);
  const absY = Math.abs(obj.axisLengthY);
  const xNeg = ox - absX;
  const xPos = ox + absX;
  const yNeg = oy - absY;
  const yPos = oy + absY;

  const color = isPreview ? '#888' : obj.color;
  const lw = isPreview ? 1 : Math.max(1, obj.lineWidth || 2);
  const alpha = isPreview ? 0.6 : (obj.opacity != null ? obj.opacity : 1);

  drawCtx.strokeStyle = color;
  drawCtx.fillStyle = color;
  drawCtx.lineWidth = lw;
  drawCtx.globalAlpha = alpha;

  if (isPreview) drawCtx.setLineDash([6, 4]);

  // X轴
  drawCtx.beginPath();
  drawCtx.moveTo(xNeg, oy);
  drawCtx.lineTo(xPos, oy);
  drawCtx.stroke();

  // Y轴
  drawCtx.beginPath();
  drawCtx.moveTo(ox, yNeg);
  drawCtx.lineTo(ox, yPos);
  drawCtx.stroke();

  // 箭头
  const arrowSize = isPreview ? 8 : 12;
  if (absX > arrowSize * 2) {
    drawCtx.beginPath(); drawCtx.moveTo(xPos, oy);
    drawCtx.lineTo(xPos - arrowSize, oy - arrowSize / 2);
    drawCtx.moveTo(xPos, oy);
    drawCtx.lineTo(xPos - arrowSize, oy + arrowSize / 2);
    drawCtx.stroke();
  }
  if (absY > arrowSize * 2) {
    drawCtx.beginPath(); drawCtx.moveTo(ox, yNeg);
    drawCtx.lineTo(ox - arrowSize / 2, yNeg + arrowSize);
    drawCtx.moveTo(ox, yNeg);
    drawCtx.lineTo(ox + arrowSize / 2, yNeg + arrowSize);
    drawCtx.stroke();
  }

  // 刻度线
  const tickSpacing = obj.tickSpacing || 50;
  const tickLen = isPreview ? 4 : (obj.tickLength || 6);
  drawCtx.lineWidth = isPreview ? 0.5 : Math.max(0.5, lw * 0.5);
  drawCtx.globalAlpha = isPreview ? 0.4 : alpha * 0.7;

  const xCount = Math.floor(absX / tickSpacing);
  for (let i = 1; i <= xCount; i++) {
    const tp = ox + i * tickSpacing;
    drawCtx.beginPath(); drawCtx.moveTo(tp, oy - tickLen); drawCtx.lineTo(tp, oy + tickLen); drawCtx.stroke();
    const tn = ox - i * tickSpacing;
    drawCtx.beginPath(); drawCtx.moveTo(tn, oy - tickLen); drawCtx.lineTo(tn, oy + tickLen); drawCtx.stroke();
  }

  const yCount = Math.floor(absY / tickSpacing);
  for (let i = 1; i <= yCount; i++) {
    const tp = oy + i * tickSpacing;
    drawCtx.beginPath(); drawCtx.moveTo(ox - tickLen, tp); drawCtx.lineTo(ox + tickLen, tp); drawCtx.stroke();
    const tn = oy - i * tickSpacing;
    drawCtx.beginPath(); drawCtx.moveTo(ox - tickLen, tn); drawCtx.lineTo(ox + tickLen, tn); drawCtx.stroke();
  }

  // 网格线（非预览）
  if (!isPreview && obj.showGridLines) {
    drawCtx.lineWidth = 0.5;
    drawCtx.globalAlpha = alpha * 0.15;
    drawCtx.setLineDash([3, 6]);
    for (let i = 1; i <= xCount; i++) {
      const tp = ox + i * tickSpacing;
      drawCtx.beginPath(); drawCtx.moveTo(tp, oy); drawCtx.lineTo(tp, yPos); drawCtx.stroke();
      const tn = ox - i * tickSpacing;
      drawCtx.beginPath(); drawCtx.moveTo(tn, oy); drawCtx.lineTo(tn, yPos); drawCtx.stroke();
    }
    for (let i = 1; i <= yCount; i++) {
      const tp = oy + i * tickSpacing;
      drawCtx.beginPath(); drawCtx.moveTo(ox, tp); drawCtx.lineTo(xPos, tp); drawCtx.stroke();
      const tn = oy - i * tickSpacing;
      drawCtx.beginPath(); drawCtx.moveTo(ox, tn); drawCtx.lineTo(xPos, tn); drawCtx.stroke();
    }
    drawCtx.setLineDash([]);
  }

  // 轴标签
  if (!isPreview && obj.labelX) {
    drawCtx.globalAlpha = alpha;
    drawCtx.font = 'bold 20px sans-serif';
    drawCtx.textAlign = 'center';
    drawCtx.textBaseline = 'bottom';
    drawCtx.fillText(obj.labelX, xPos + 12, oy - 4);
  }
  if (!isPreview && obj.labelY) {
    drawCtx.globalAlpha = alpha;
    drawCtx.font = 'bold 20px sans-serif';
    drawCtx.textAlign = 'left';
    drawCtx.textBaseline = 'middle';
    drawCtx.fillText(obj.labelY, ox + 6, yPos + 12);
  }

  // 原点标记
  if (!isPreview) {
    drawCtx.globalAlpha = alpha * 0.6;
    drawCtx.lineWidth = 1;
    drawCtx.beginPath();
    drawCtx.arc(ox, oy, 3, 0, Math.PI * 2);
    drawCtx.fillStyle = '#666';
    drawCtx.fill();
    drawCtx.strokeStyle = '#666';
    drawCtx.stroke();
  }

  drawCtx.restore();
}

function drawSelectionBox(obj) {
  if (!obj) return;

  ctx.save();
  ctx.strokeStyle = '#0066ff';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);

  let bounds;
  if (obj.type === 'rect') {
    bounds = { x: obj.x - 5, y: obj.y - 5, width: obj.width + 10, height: obj.height + 10 };
  } else if (obj.type === 'circle') {
    bounds = { x: obj.x - obj.radiusX - 5, y: obj.y - obj.radiusY - 5, width: obj.radiusX * 2 + 10, height: obj.radiusY * 2 + 10 };
  } else if (obj.type === 'freehand' || obj.type === 'eraser') {
    if (obj.bbox) {
      bounds = { x: obj.bbox.minX - 5, y: obj.bbox.minY - 5, width: obj.bbox.maxX - obj.bbox.minX + 10, height: obj.bbox.maxY - obj.bbox.minY + 10 };
    }
  } else if (obj.type === 'text') {
    ctx.font = `${obj.fontSize}px ${obj.fontFamily}`;
    const metrics = ctx.measureText(obj.text);
    bounds = { x: obj.x - 5, y: obj.y - 5, width: metrics.width + 10, height: obj.fontSize + 10 };
  } else if (obj.type === 'line' || obj.type === 'arrow') {
    const minX = Math.min(obj.x1, obj.x2) - 10;
    const minY = Math.min(obj.y1, obj.y2) - 10;
    const maxX = Math.max(obj.x1, obj.x2) + 10;
    const maxY = Math.max(obj.y1, obj.y2) + 10;
    bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  } else if (obj.type === 'counter') {
    const r = obj.radius || 20;
    bounds = { x: obj.x - r - 5, y: obj.y - r - 5, width: r * 2 + 10, height: r * 2 + 10 };
  } else if (obj.type === 'coord-grid') {
    const absX = Math.abs(obj.axisLengthX);
    const absY = Math.abs(obj.axisLengthY);
    const minX = obj.originX - absX - 10;
    const minY = obj.originY - absY - 10;
    const maxX = obj.originX + absX + 10;
    const maxY = obj.originY + absY + 10;
    bounds = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  }

  if (bounds) {
    ctx.strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);

    // 旋转手柄
    const hx = bounds.x + bounds.width / 2;
    const hy = bounds.y - 12;
    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#0066ff';
    ctx.beginPath();
    ctx.moveTo(hx, hy + 6);
    ctx.lineTo(hx, bounds.y);
    ctx.stroke();
    ctx.fillStyle = '#0066ff';
    ctx.beginPath();
    ctx.arc(hx, hy, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
  ctx.restore();
}

function redrawCanvas() {
  ctx.clearRect(0, 0, canvas.width / window.devicePixelRatio, canvas.height / window.devicePixelRatio);

  state.objects.forEach(obj => {
    ctx.strokeStyle = obj.color;
    ctx.fillStyle = obj.color;
    ctx.lineWidth = obj.lineWidth || 3;
    ctx.globalAlpha = obj.opacity !== undefined ? obj.opacity : 1;

    if (obj.dashEnabled) {
      ctx.setLineDash([10, 5]);
    } else {
      ctx.setLineDash([]);
    }

    if (obj.type === 'freehand') {
      if (obj.points && obj.points.length >= 2) {
        ctx.save();
        if (obj.rotation) {
          const centerX = (obj.bbox.minX + obj.bbox.maxX) / 2;
          const centerY = (obj.bbox.minY + obj.bbox.maxY) / 2;
          ctx.translate(centerX, centerY);
          ctx.rotate(obj.rotation * Math.PI / 180);
          ctx.translate(-centerX, -centerY);
        }
        ctx.strokeStyle = obj.color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const baseWidth = obj.lineWidth;
        ctx.lineWidth = baseWidth;
        ctx.beginPath();
        ctx.moveTo(obj.points[0].x, obj.points[0].y);
        for (let i = 1; i < obj.points.length; i++) {
          ctx.lineTo(obj.points[i].x, obj.points[i].y);
        }
        ctx.stroke();
        ctx.restore();
      }
    } else if (obj.type === 'eraser') {
      if (obj.points && obj.points.length >= 2) {
        ctx.save();
        if (obj.rotation) {
          const centerX = (obj.bbox.minX + obj.bbox.maxX) / 2;
          const centerY = (obj.bbox.minY + obj.bbox.maxY) / 2;
          ctx.translate(centerX, centerY);
          ctx.rotate(obj.rotation * Math.PI / 180);
          ctx.translate(-centerX, -centerY);
        }
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        const baseWidth = obj.lineWidth;
        ctx.lineWidth = baseWidth;
        ctx.beginPath();
        ctx.moveTo(obj.points[0].x, obj.points[0].y);
        for (let i = 1; i < obj.points.length; i++) {
          ctx.lineTo(obj.points[i].x, obj.points[i].y);
        }
        ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.restore();
      }
    } else if (obj.type === 'rect') {
      ctx.save();
      if (obj.rotation) {
        const centerX = obj.x + obj.width / 2;
        const centerY = obj.y + obj.height / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate(obj.rotation * Math.PI / 180);
        ctx.translate(-centerX, -centerY);
      }
      if (obj.fillEnabled) ctx.fillRect(obj.x, obj.y, obj.width, obj.height);
      ctx.strokeRect(obj.x, obj.y, obj.width, obj.height);
      ctx.restore();
    } else if (obj.type === 'circle') {
      ctx.save();
      if (obj.rotation) {
        ctx.translate(obj.x, obj.y);
        ctx.rotate(obj.rotation * Math.PI / 180);
        ctx.translate(-obj.x, -obj.y);
      }
      ctx.beginPath();
      ctx.ellipse(obj.x, obj.y, obj.radiusX, obj.radiusY, 0, 0, Math.PI * 2);
      if (obj.fillEnabled) ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'line') {
      ctx.save();
      if (obj.rotation) {
        const centerX = (obj.x1 + obj.x2) / 2;
        const centerY = (obj.y1 + obj.y2) / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate(obj.rotation * Math.PI / 180);
        ctx.translate(-centerX, -centerY);
      }
      ctx.beginPath();
      ctx.moveTo(obj.x1, obj.y1);
      ctx.lineTo(obj.x2, obj.y2);
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'arrow') {
      ctx.save();
      if (obj.rotation) {
        const centerX = (obj.x1 + obj.x2) / 2;
        const centerY = (obj.y1 + obj.y2) / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate(obj.rotation * Math.PI / 180);
        ctx.translate(-centerX, -centerY);
      }
      ctx.beginPath();
      ctx.moveTo(obj.x1, obj.y1);
      ctx.lineTo(obj.x2, obj.y2);
      ctx.stroke();
      const a = Math.atan2(obj.y2 - obj.y1, obj.x2 - obj.x1);
      const hl = Math.max(12, (obj.lineWidth || 3) * 4);
      ctx.beginPath();
      ctx.moveTo(obj.x2, obj.y2);
      ctx.lineTo(obj.x2 - hl * Math.cos(a - 0.5), obj.y2 - hl * Math.sin(a - 0.5));
      ctx.moveTo(obj.x2, obj.y2);
      ctx.lineTo(obj.x2 - hl * Math.cos(a + 0.5), obj.y2 - hl * Math.sin(a + 0.5));
      ctx.stroke();
      ctx.restore();
    } else if (obj.type === 'text') {
      if (state.editingTextIndex !== null && state.objects[state.editingTextIndex] === obj) {
        // 正在编辑的文字由 contenteditable div 展示
      } else {
        ctx.save();
        if (obj.rotation) {
          ctx.translate(obj.x, obj.y);
          ctx.rotate(obj.rotation * Math.PI / 180);
          ctx.translate(-obj.x, -obj.y);
        }
        ctx.font = `${obj.fontSize}px ${obj.fontFamily}`;
        ctx.textBaseline = 'top';
        obj.text.split('\n').forEach((line, i) => {
          ctx.fillText(line, obj.x, obj.y + i * obj.fontSize * 1.2);
        });
        ctx.restore();
      }
    } else if (obj.type === 'counter') {
      ctx.save();
      const r = obj.radius || 20;
      ctx.beginPath();
      ctx.arc(obj.x, obj.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.strokeStyle = obj.color;
      ctx.lineWidth = Math.max(2, obj.lineWidth || 3);
      ctx.stroke();
      ctx.fillStyle = obj.color;
      ctx.font = `bold ${r}px Microsoft YaHei, Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obj.number, obj.x, obj.y);
      ctx.restore();
    } else if (obj.type === 'coord-grid') {
      drawCoordGridOnCanvas(ctx, obj, false);
    }
  });

  ctx.setLineDash([]);

  state.selectedObjects.forEach(idx => {
    drawSelectionBox(state.objects[idx]);
  });
}

function drawGrid() {
  const oldGrid = document.getElementById('wph-grid-canvas');
  if (oldGrid) oldGrid.remove();

  if (!state.gridEnabled) {
    overlay.style.display = state.enabled ? 'block' : 'none';
    return;
  }

  overlay.style.display = 'block';

  const gridSize = 50;
  const gridCanvas = document.createElement('canvas');
  gridCanvas.id = 'wph-grid-canvas';
  const dpr = window.devicePixelRatio || 1;
  gridCanvas.width = window.innerWidth * dpr;
  gridCanvas.height = window.innerHeight * dpr;
  gridCanvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;z-index:2147483646;pointer-events:none;';
  document.body.appendChild(gridCanvas);

  const gCtx = gridCanvas.getContext('2d');
  gCtx.scale(dpr, dpr);

  const w = window.innerWidth;
  const h = window.innerHeight;

  gCtx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
  gCtx.lineWidth = 1;
  gCtx.beginPath();
  for (let x = 0; x <= w; x += gridSize) { gCtx.moveTo(x, 0); gCtx.lineTo(x, h); }
  for (let y = 0; y <= h; y += gridSize) { gCtx.moveTo(0, y); gCtx.lineTo(w, y); }
  gCtx.stroke();

  gCtx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  gCtx.lineWidth = 1;
  gCtx.beginPath();
  for (let x = 0; x <= w; x += gridSize) { gCtx.moveTo(x, 0); gCtx.lineTo(x, h); }
  for (let y = 0; y <= h; y += gridSize) { gCtx.moveTo(0, y); gCtx.lineTo(w, y); }
  gCtx.stroke();

  gCtx.fillStyle = 'rgba(0, 0, 0, 0.2)';
  for (let x = 0; x <= w; x += gridSize) {
    for (let y = 0; y <= h; y += gridSize) { gCtx.beginPath(); gCtx.arc(x, y, 1.5, 0, Math.PI * 2); gCtx.fill(); }
  }
  gCtx.fillStyle = 'rgba(255, 255, 255, 0.2)';
  for (let x = 0; x <= w; x += gridSize) {
    for (let y = 0; y <= h; y += gridSize) { gCtx.beginPath(); gCtx.arc(x, y, 1.5, 0, Math.PI * 2); gCtx.fill(); }
  }
}

function drawScreenshotOverlay() {
  const drawCtx = _screenshotCtx;
  if (!drawCtx) return;

  drawCtx.clearRect(0, 0, _screenshotCanvas.width / window.devicePixelRatio, _screenshotCanvas.height / window.devicePixelRatio);

  const x = Math.min(state.screenshotStartX, state.screenshotEndX);
  const y = Math.min(state.screenshotStartY, state.screenshotEndY);
  const width = Math.abs(state.screenshotEndX - state.screenshotStartX);
  const height = Math.abs(state.screenshotEndY - state.screenshotStartY);

  if (width < 5 || height < 5) return;

  drawCtx.strokeStyle = '#e74c3c';
  drawCtx.lineWidth = 2;
  drawCtx.setLineDash([]);
  drawCtx.strokeRect(x, y, width, height);

  const handleSize = 8;
  drawCtx.fillStyle = '#e74c3c';
  drawCtx.fillRect(x - handleSize / 2, y - handleSize / 2, handleSize, handleSize);
  drawCtx.fillRect(x + width - handleSize / 2, y - handleSize / 2, handleSize, handleSize);
  drawCtx.fillRect(x - handleSize / 2, y + height - handleSize / 2, handleSize, handleSize);
  drawCtx.fillRect(x + width - handleSize / 2, y + height - handleSize / 2, handleSize, handleSize);

  drawCtx.strokeStyle = 'rgba(231, 76, 60, 0.5)';
  drawCtx.lineWidth = 1;
  drawCtx.setLineDash([4, 4]);
  drawCtx.beginPath();
  drawCtx.moveTo(x, y + height / 2);
  drawCtx.lineTo(x + width, y + height / 2);
  drawCtx.stroke();
  drawCtx.beginPath();
  drawCtx.moveTo(x + width / 2, y);
  drawCtx.lineTo(x + width / 2, y + height);
  drawCtx.stroke();
  drawCtx.setLineDash([]);

  drawCtx.fillStyle = '#e74c3c';
  drawCtx.font = 'bold 12px Microsoft YaHei, sans-serif';
  const sizeText = `${Math.round(width)} × ${Math.round(height)}`;
  const textWidth = drawCtx.measureText(sizeText).width;

  drawCtx.fillStyle = 'rgba(0, 0, 0, 0.7)';
  const padding = 6;
  const textX = x + width / 2 - textWidth / 2 - padding;
  const textY = y - 28;
  drawCtx.fillRect(textX, textY, textWidth + padding * 2, 20);

  drawCtx.fillStyle = '#fff';
  drawCtx.fillText(sizeText, textX + padding, textY + 14);

  drawCtx.font = '11px Microsoft YaHei, sans-serif';
  drawCtx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  drawCtx.fillText(`(${Math.round(x)}, ${Math.round(y)})`, x, y + height + 16);
}
