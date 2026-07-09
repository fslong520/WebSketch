/**
 * WebSketch - Geometry & Hit Detection
 * 几何计算、命中检测、吸附、镜像、旋转状态初始化
 */
'use strict';

// Shift约束：正方形/正圆/45度线
function constrainShape(sx, sy, ex, ey, shiftKey) {
  if (!shiftKey) return { ex, ey };

  if (state.tool === 'rect') {
    const dx = ex - sx;
    const dy = ey - sy;
    const size = Math.max(Math.abs(dx), Math.abs(dy));
    return { ex: sx + size * Math.sign(dx || 1), ey: sy + size * Math.sign(dy || 1) };
  }

  if (state.tool === 'circle') {
    const dx = ex - sx;
    const dy = ey - sy;
    const size = Math.max(Math.abs(dx), Math.abs(dy));
    return { ex: sx + size * Math.sign(dx || 1), ey: sy + size * Math.sign(dy || 1) };
  }

  if (state.tool === 'line' || state.tool === 'arrow') {
    const dx = ex - sx;
    const dy = ey - sy;
    const angle = Math.atan2(dy, dx);
    const dist = Math.sqrt(dx * dx + dy * dy);
    const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
    return { ex: sx + dist * Math.cos(snapAngle), ey: sy + dist * Math.sin(snapAngle) };
  }

  return { ex, ey };
}

// 端点吸附距离
const SNAP_DISTANCE = 10;

function getSnapPoints() {
  const points = [];
  state.objects.forEach(obj => {
    if (obj.type === 'rect') {
      points.push({ x: obj.x, y: obj.y });
      points.push({ x: obj.x + obj.width, y: obj.y });
      points.push({ x: obj.x, y: obj.y + obj.height });
      points.push({ x: obj.x + obj.width, y: obj.y + obj.height });
      points.push({ x: obj.x + obj.width / 2, y: obj.y });
      points.push({ x: obj.x + obj.width / 2, y: obj.y + obj.height });
      points.push({ x: obj.x, y: obj.y + obj.height / 2 });
      points.push({ x: obj.x + obj.width, y: obj.y + obj.height / 2 });
    } else if (obj.type === 'circle') {
      points.push({ x: obj.x, y: obj.y });
      points.push({ x: obj.x + obj.radiusX, y: obj.y });
      points.push({ x: obj.x - obj.radiusX, y: obj.y });
      points.push({ x: obj.x, y: obj.y + obj.radiusY });
      points.push({ x: obj.x, y: obj.y - obj.radiusY });
    } else if (obj.type === 'line' || obj.type === 'arrow') {
      points.push({ x: obj.x1, y: obj.y1 });
      points.push({ x: obj.x2, y: obj.y2 });
    } else if (obj.type === 'text') {
      points.push({ x: obj.x, y: obj.y });
    } else if (obj.type === 'counter') {
      points.push({ x: obj.x, y: obj.y });
    } else if (obj.type === 'coord-grid') {
      points.push({ x: obj.originX, y: obj.originY });
      points.push({ x: obj.originX + obj.axisLengthX, y: obj.originY });
      points.push({ x: obj.originX - obj.axisLengthX, y: obj.originY });
      points.push({ x: obj.originX, y: obj.originY + obj.axisLengthY });
      points.push({ x: obj.originX, y: obj.originY - obj.axisLengthY });
    } else if ((obj.type === 'freehand' || obj.type === 'eraser') && obj.points) {
      if (obj.points.length > 0) {
        points.push({ x: obj.points[0].x, y: obj.points[0].y });
        points.push({ x: obj.points[obj.points.length - 1].x, y: obj.points[obj.points.length - 1].y });
      }
    }
  });
  return points;
}

function snapToPoint(x, y) {
  const snapPoints = getSnapPoints();
  let bestDist = SNAP_DISTANCE;
  let snapped = { x, y, snapped: false };

  for (const p of snapPoints) {
    const dist = Math.sqrt((x - p.x) ** 2 + (y - p.y) ** 2);
    if (dist < bestDist) {
      bestDist = dist;
      snapped = { x: p.x, y: p.y, snapped: true };
    }
  }

  if (state.gridEnabled) {
    const gridSize = 50;
    const gridSnapDist = 15;
    const gx = Math.round(x / gridSize) * gridSize;
    const gy = Math.round(y / gridSize) * gridSize;
    const gDist = Math.sqrt((x - gx) ** 2 + (y - gy) ** 2);
    if (gDist < gridSnapDist && (!snapped.snapped || gDist < bestDist)) {
      snapped = { x: gx, y: gy, snapped: true };
    }
  }

  return snapped;
}

function snapDraggedObject(obj) {
  if (!obj) return;

  let snapX, snapY;

  if (obj.type === 'rect' || obj.type === 'text' || obj.type === 'counter') {
    snapX = obj.x; snapY = obj.y;
  } else if (obj.type === 'circle') {
    snapX = obj.x; snapY = obj.y;
  } else if (obj.type === 'coord-grid') {
    snapX = obj.originX; snapY = obj.originY;
  } else if (obj.type === 'line' || obj.type === 'arrow') {
    const snapped1 = snapToPoint(obj.x1, obj.y1);
    const dx = snapped1.x - obj.x1;
    const dy = snapped1.y - obj.y1;
    if (snapped1.snapped) {
      obj.x1 += dx; obj.y1 += dy;
      obj.x2 += dx; obj.y2 += dy;
    }
    return;
  } else if ((obj.type === 'freehand' || obj.type === 'eraser') && obj.bbox) {
    snapX = obj.bbox.minX; snapY = obj.bbox.minY;
  } else {
    return;
  }

  const snapped = snapToPoint(snapX, snapY);
  if (snapped.snapped) {
    const dx = snapped.x - snapX;
    const dy = snapped.y - snapY;

    if (obj.type === 'freehand' || obj.type === 'eraser') {
      obj.points.forEach(p => { p.x += dx; p.y += dy; });
      obj.bbox.minX += dx; obj.bbox.minY += dy;
      obj.bbox.maxX += dx; obj.bbox.maxY += dy;
    } else if (obj.type === 'coord-grid') {
      obj.originX += dx; obj.originY += dy;
    } else {
      obj.x += dx; obj.y += dy;
    }
  }
}

// 命中检测
function hitTest(x, y) {
  for (let i = state.objects.length - 1; i >= 0; i--) {
    const obj = state.objects[i];
    if (obj.type === 'freehand' || obj.type === 'eraser') {
      for (let j = 0; j < obj.points.length - 1; j++) {
        const dist = pointToLineDistance(x, y, obj.points[j].x, obj.points[j].y, obj.points[j+1].x, obj.points[j+1].y);
        if (dist < Math.max(10, obj.lineWidth)) return i;
      }
    } else if (obj.type === 'rect') {
      if (obj.rotation) {
        const centerX = obj.x + obj.width / 2;
        const centerY = obj.y + obj.height / 2;
        const angle = -obj.rotation * Math.PI / 180;
        const dx = x - centerX;
        const dy = y - centerY;
        const localX = dx * Math.cos(angle) - dy * Math.sin(angle) + centerX;
        const localY = dx * Math.sin(angle) + dy * Math.cos(angle) + centerY;
        if (localX >= obj.x && localX <= obj.x + obj.width && localY >= obj.y && localY <= obj.y + obj.height) return i;
      } else {
        if (x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height) return i;
      }
    } else if (obj.type === 'circle') {
      const dx = (x - obj.x) / obj.radiusX;
      const dy = (y - obj.y) / obj.radiusY;
      if (dx * dx + dy * dy <= 1) return i;
    } else if (obj.type === 'text') {
      if (obj.rotation) {
        const angle = -obj.rotation * Math.PI / 180;
        const dx = x - obj.x;
        const dy = y - obj.y;
        const localX = dx * Math.cos(angle) - dy * Math.sin(angle) + obj.x;
        const localY = dx * Math.sin(angle) + dy * Math.cos(angle) + obj.y;
        ctx.font = `${obj.fontSize}px ${obj.fontFamily}`;
        const metrics = ctx.measureText(obj.text);
        const textWidth = metrics.width;
        const textHeight = obj.fontSize;
        if (localX >= obj.x && localX <= obj.x + textWidth && localY >= obj.y && localY <= obj.y + textHeight) return i;
      } else {
        ctx.font = `${obj.fontSize}px ${obj.fontFamily}`;
        const metrics = ctx.measureText(obj.text);
        const textWidth = metrics.width;
        const textHeight = obj.fontSize;
        if (x >= obj.x && x <= obj.x + textWidth && y >= obj.y && y <= obj.y + textHeight) return i;
      }
    } else if (obj.type === 'line' || obj.type === 'arrow') {
      if (obj.rotation) {
        const centerX = (obj.x1 + obj.x2) / 2;
        const centerY = (obj.y1 + obj.y2) / 2;
        const angle = -obj.rotation * Math.PI / 180;
        const dx = x - centerX;
        const dy = y - centerY;
        const localX = dx * Math.cos(angle) - dy * Math.sin(angle) + centerX;
        const localY = dx * Math.sin(angle) + dy * Math.cos(angle) + centerY;
        const dist = pointToLineDistance(localX, localY, obj.x1, obj.y1, obj.x2, obj.y2);
        if (dist < 10) return i;
      } else {
        const dist = pointToLineDistance(x, y, obj.x1, obj.y1, obj.x2, obj.y2);
        if (dist < 10) return i;
      }
    } else if (obj.type === 'counter') {
      const dx = x - obj.x;
      const dy = y - obj.y;
      const r = obj.radius || 20;
      if (dx * dx + dy * dy <= r * r) return i;
    } else if (obj.type === 'coord-grid') {
      let testX = x, testY = y;
      if (obj.rotation) {
        const angle = -obj.rotation * Math.PI / 180;
        const dx2 = x - obj.originX;
        const dy2 = y - obj.originY;
        testX = dx2 * Math.cos(angle) - dy2 * Math.sin(angle) + obj.originX;
        testY = dx2 * Math.sin(angle) + dy2 * Math.cos(angle) + obj.originY;
      }
      const ox = obj.originX, oy = obj.originY;
      const absX = Math.abs(obj.axisLengthX);
      const absY = Math.abs(obj.axisLengthY);
      const xNeg = ox - absX, xPos = ox + absX;
      const yNeg = oy - absY, yPos = oy + absY;
      const distOrigin = Math.sqrt((testX - ox) ** 2 + (testY - oy) ** 2);
      if (distOrigin < 15) return i;
      const distX = pointToLineDistance(testX, testY, xNeg, oy, xPos, oy);
      if (distX < 10 && testX >= xNeg && testX <= xPos) return i;
      const distY = pointToLineDistance(testX, testY, ox, yNeg, ox, yPos);
      if (distY < 10 && testY >= yNeg && testY <= yPos) return i;
    }
  }
  return -1;
}

function pointToLineDistance(px, py, x1, y1, x2, y2) {
  const A = px - x1, B = py - y1, C = x2 - x1, D = y2 - y1;
  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = lenSq !== 0 ? dot / lenSq : -1;
  param = Math.max(0, Math.min(1, param));
  const xx = x1 + param * C, yy = y1 + param * D;
  return Math.sqrt((px - xx) ** 2 + (py - yy) ** 2);
}

function getObjectBounds(obj) {
  if (!obj) return null;
  if (obj.type === 'rect') {
    return { x: obj.x - 5, y: obj.y - 5, width: obj.width + 10, height: obj.height + 10 };
  } else if (obj.type === 'circle') {
    return { x: obj.x - obj.radiusX - 5, y: obj.y - obj.radiusY - 5, width: obj.radiusX * 2 + 10, height: obj.radiusY * 2 + 10 };
  } else if (obj.type === 'freehand' || obj.type === 'eraser') {
    if (!obj.bbox) computeBbox(obj);
    if (obj.bbox) return { x: obj.bbox.minX - 5, y: obj.bbox.minY - 5, width: obj.bbox.maxX - obj.bbox.minX + 10, height: obj.bbox.maxY - obj.bbox.minY + 10 };
  } else if (obj.type === 'text') {
    ctx.font = `${obj.fontSize}px ${obj.fontFamily}`;
    const metrics = ctx.measureText(obj.text);
    return { x: obj.x - 5, y: obj.y - 5, width: metrics.width + 10, height: obj.fontSize + 10 };
  } else if (obj.type === 'line' || obj.type === 'arrow') {
    const minX = Math.min(obj.x1, obj.x2) - 10;
    const minY = Math.min(obj.y1, obj.y2) - 10;
    const maxX = Math.max(obj.x1, obj.x2) + 10;
    const maxY = Math.max(obj.y1, obj.y2) + 10;
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  } else if (obj.type === 'counter') {
    const r = (obj.radius || 20) + 5;
    return { x: obj.x - r, y: obj.y - r, width: r * 2, height: r * 2 };
  } else if (obj.type === 'coord-grid') {
    const absX = Math.abs(obj.axisLengthX);
    const absY = Math.abs(obj.axisLengthY);
    const minX = obj.originX - absX - 10;
    const minY = obj.originY - absY - 10;
    const maxX = obj.originX + absX + 10;
    const maxY = obj.originY + absY + 10;
    return { x: minX - 5, y: minY - 5, width: maxX - minX + 10, height: maxY - minY + 10 };
  }
  return null;
}

function marqueeHitTest(rx, ry, rw, rh) {
  const hits = [];
  if (rw < 3 || rh < 3) return hits;
  for (let i = state.objects.length - 1; i >= 0; i--) {
    const obj = state.objects[i];
    const b = getObjectBounds(obj);
    if (!b) continue;
    if (b.x < rx + rw && b.x + b.width > rx && b.y < ry + rh && b.y + b.height > ry) {
      hits.push(i);
    }
  }
  return hits.reverse();
}

function computeBbox(obj) {
  if (!obj.points || obj.points.length === 0) return;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  obj.points.forEach(p => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  });
  obj.bbox = { minX, minY, maxX, maxY };
}

function mirrorObject(obj, axis) {
  if (!obj) return;
  let cx, cy;
  if (obj.type === 'rect') {
    cx = obj.x + obj.width / 2; cy = obj.y + obj.height / 2;
  } else if (obj.type === 'circle') {
    cx = obj.x; cy = obj.y;
  } else if (obj.type === 'line' || obj.type === 'arrow') {
    cx = (obj.x1 + obj.x2) / 2; cy = (obj.y1 + obj.y2) / 2;
  } else if (obj.type === 'text') {
    ctx.font = `${obj.fontSize}px ${obj.fontFamily}`;
    const tw = ctx.measureText(obj.text).width;
    cx = obj.x + tw / 2; cy = obj.y + obj.fontSize / 2;
  } else if (obj.type === 'counter') {
    cx = obj.x; cy = obj.y;
  } else if (obj.type === 'coord-grid') {
    cx = obj.originX; cy = obj.originY;
  } else if (obj.type === 'freehand' || obj.type === 'eraser') {
    if (!obj.bbox) computeBbox(obj);
    cx = (obj.bbox.minX + obj.bbox.maxX) / 2;
    cy = (obj.bbox.minY + obj.bbox.maxY) / 2;
  } else { return; }
  if (axis === 'h') {
    if (obj.type === 'rect') { obj.x = 2 * cx - obj.x - obj.width; }
    else if (obj.type === 'circle' || obj.type === 'counter') { obj.x = 2 * cx - obj.x; }
    else if (obj.type === 'coord-grid') { obj.originX = 2 * cx - obj.originX; }
    else if (obj.type === 'line' || obj.type === 'arrow') {
      obj.x1 = 2 * cx - obj.x1; obj.x2 = 2 * cx - obj.x2;
    } else if (obj.type === 'text') { /* no-op */ }
    else if (obj.type === 'freehand' || obj.type === 'eraser') {
      obj.points.forEach(p => p.x = 2 * cx - p.x);
      if (obj.bbox) { const tx = obj.bbox.minX; obj.bbox.minX = 2 * cx - obj.bbox.maxX; obj.bbox.maxX = 2 * cx - tx; }
    }
  } else if (axis === 'v') {
    if (obj.type === 'rect') { obj.y = 2 * cy - obj.y - obj.height; }
    else if (obj.type === 'circle' || obj.type === 'counter') { obj.y = 2 * cy - obj.y; }
    else if (obj.type === 'coord-grid') { obj.originY = 2 * cy - obj.originY; }
    else if (obj.type === 'line' || obj.type === 'arrow') {
      obj.y1 = 2 * cy - obj.y1; obj.y2 = 2 * cy - obj.y2;
    } else if (obj.type === 'text') { /* no-op */ }
    else if (obj.type === 'freehand' || obj.type === 'eraser') {
      obj.points.forEach(p => p.y = 2 * cy - p.y);
      if (obj.bbox) { const ty = obj.bbox.minY; obj.bbox.minY = 2 * cy - obj.bbox.maxY; obj.bbox.maxY = 2 * cy - ty; }
    }
  }
}

function getObjectCenter(obj) {
  if (obj.type === 'rect') return { x: obj.x + obj.width / 2, y: obj.y + obj.height / 2 };
  if (obj.type === 'circle') return { x: obj.x, y: obj.y };
  if (obj.type === 'freehand' || obj.type === 'eraser') {
    if (!obj.bbox) computeBbox(obj);
    if (obj.bbox) return { x: (obj.bbox.minX + obj.bbox.maxX) / 2, y: (obj.bbox.minY + obj.bbox.maxY) / 2 };
    return { x: 0, y: 0 };
  }
  if (obj.type === 'text') {
    ctx.font = obj.fontSize + 'px ' + obj.fontFamily;
    return { x: obj.x + ctx.measureText(obj.text).width / 2, y: obj.y + obj.fontSize / 2 };
  }
  if (obj.type === 'line' || obj.type === 'arrow') return { x: (obj.x1 + obj.x2) / 2, y: (obj.y1 + obj.y2) / 2 };
  if (obj.type === 'counter') return { x: obj.x, y: obj.y };
  return { x: 0, y: 0 };
}

function moveObjectBy(obj, dx, dy) {
  if (obj.type === 'rect' || obj.type === 'circle' || obj.type === 'text' || obj.type === 'counter') {
    obj.x += dx; obj.y += dy;
  } else if (obj.type === 'freehand' || obj.type === 'eraser') {
    obj.points.forEach(function(p) { p.x += dx; p.y += dy; });
    if (obj.bbox) { obj.bbox.minX += dx; obj.bbox.minY += dy; obj.bbox.maxX += dx; obj.bbox.maxY += dy; }
  } else if (obj.type === 'line' || obj.type === 'arrow') {
    obj.x1 += dx; obj.y1 += dy; obj.x2 += dx; obj.y2 += dy;
  }
}

// 初始化群组旋转状态
function initGroupRotationState(e) {
  let sumX = 0, sumY = 0, count = 0;
  state.selectedObjects.forEach(function(idx) {
    const b = getObjectBounds(state.objects[idx]);
    if (b) { sumX += b.x + b.width / 2; sumY += b.y + b.height / 2; count++; }
  });
  state._groupCenter = count > 0 ? { x: sumX / count, y: sumY / count } : { x: e.clientX, y: e.clientY };
  state._rotateInitStates = {};
  state.selectedObjects.forEach(function(idx) {
    const o = state.objects[idx];
    const init = { rot: o.rotation || 0 };
    if (o.type === 'rect') {
      init.pos = { x: o.x, y: o.y, w: o.width, h: o.height };
    } else if (o.type === 'circle' || o.type === 'text' || o.type === 'counter') {
      init.pos = { x: o.x, y: o.y };
    } else if (o.type === 'line' || o.type === 'arrow') {
      init.pos = { x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2 };
    } else if (o.type === 'freehand' || o.type === 'eraser') {
      if (!o.bbox) computeBbox(o);
      init.pos = { points: o.points.map(function(p) { return { x: p.x, y: p.y }; }) };
    } else if (o.type === 'coord-grid') {
      init.pos = { ox: o.originX, oy: o.originY };
    } else {
      init.pos = { x: 0, y: 0 };
    }
    state._rotateInitStates[idx] = init;
  });
}
