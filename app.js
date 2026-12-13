const canvas = document.querySelector("#posterCanvas");
const ctx = canvas.getContext("2d");

const imageInput = document.querySelector("#imageInput");
const imageInput2 = document.querySelector("#imageInput2");
const captionInput = document.querySelector("#captionInput");
const autoFitInput = document.querySelector("#autoFitInput");
const textSizeInput = document.querySelector("#textSizeInput");
const textOffsetYInput = document.querySelector("#textOffsetYInput");
const lineHeightInput = document.querySelector("#lineHeightInput");
const zoomInput = document.querySelector("#zoomInput");
const offsetXInput = document.querySelector("#offsetXInput");
const offsetYInput = document.querySelector("#offsetYInput");
const activeImageInput = document.querySelector("#activeImageInput");
const blendLocationInput = document.querySelector("#blendLocationInput");
const blendStrengthInput = document.querySelector("#blendStrengthInput");
const monoInput = document.querySelector("#monoInput");
const markdownInput = document.querySelector("#markdownInput");
const manualLinesInput = document.querySelector("#manualLinesInput");
const dualPhotoInput = document.querySelector("#dualPhotoInput");
const downloadButton = document.querySelector("#downloadButton");
const shareButton = document.querySelector("#shareButton");
const resetButton = document.querySelector("#resetButton");

let templatePhotoCutoutTransparent = true;

const template = new Image();
template.src = "assets/postare-rage-template.png?v=13";

const state = {
  image: null,
  image2: null,
  caption: captionInput.value,
  textSize: Number(textSizeInput.value),
  textOffsetY: Number(textOffsetYInput.value),
  lineHeight: Number(lineHeightInput.value),
  zoom: Number(zoomInput.value),
  zoom2: Number(zoomInput.value),
  offsetX: Number(offsetXInput.value),
  offsetY: Number(offsetYInput.value),
  offsetX2: 0,
  offsetY2: 0,
  blendLocation: Number(blendLocationInput.value),
  blendStrength: Number(blendStrengthInput.value),
  mono: monoInput.checked,
  markdown: markdownInput.checked,
  manualLines: manualLinesInput.checked,
  dualPhoto: dualPhotoInput.checked,
  activeImage: activeImageInput.value,
  textSizeRanges: [],
  lineHeightRanges: [],
  selectedTextRange: null,
  dragging: false,
  lastPoint: null,
};

const W = canvas.width;
const H = canvas.height;
const photoArea = { x: 0, y: 0, w: W, h: 900 };
const captionArea = { x: 50, y: 875, w: 980, h: 300 };
// The Notes body starts below the template toolbar and ends inside the bottom border.
const notesBodyCenterY = (839 + 1251) / 2;
const captionPadding = 16;
const captionFont = '"Bebas Neue", sans-serif';
const captionWhite = "#f7f7f7";
const logoGreen = "#05f439";

function draw() {
  ctx.clearRect(0, 0, W, H);

  if (templatePhotoCutoutTransparent) {
    drawPhotoLayer();
    drawTemplateLayer();
  } else {
    drawTemplateLayer();
    drawPhotoLayer();
  }

  drawCaption();
}

function drawTemplateLayer() {
  if (template.complete && template.naturalWidth) {
    ctx.drawImage(template, 0, 0, W, H);
  }
}

function drawPhotoLayer() {
  if (!state.image) return;

  ctx.save();
  ctx.beginPath();
  ctx.rect(photoArea.x, photoArea.y, photoArea.w, photoArea.h);
  ctx.clip();

  const img = state.image;
  const cover = coverRect(img.width, img.height, photoArea.w, photoArea.h);
  const drawW = cover.w * state.zoom;
  const drawH = cover.h * state.zoom;
  const drawX = photoArea.x + (photoArea.w - drawW) / 2 + state.offsetX;
  const drawY = photoArea.y + (photoArea.h - drawH) / 2 + state.offsetY;

  if (state.mono) ctx.filter = "grayscale(1) contrast(1.08)";
  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  if (state.dualPhoto && state.image2) {
    const img2 = state.image2;
    const cover2 = coverRect(img2.width, img2.height, photoArea.w, photoArea.h);
    const drawW2 = cover2.w * state.zoom2;
    const drawH2 = cover2.h * state.zoom2;
    const drawX2 = photoArea.x + (photoArea.w - drawW2) / 2 + state.offsetX2;
    const drawY2 = photoArea.y + (photoArea.h - drawH2) / 2 + state.offsetY2;

    const overlayCanvas = document.createElement("canvas");
    overlayCanvas.width = W;
    overlayCanvas.height = H;
    const overlayCtx = overlayCanvas.getContext("2d");
    overlayCtx.drawImage(img2, drawX2, drawY2, drawW2, drawH2);

    const blendCenter = photoArea.x + photoArea.w * (state.blendLocation / 100);
    const tightBlendWidth = photoArea.w * 0.08;
    const blendStart = blendCenter - tightBlendWidth / 2;
    const blendEnd = blendCenter + tightBlendWidth / 2;
    const overlayMask = overlayCtx.createLinearGradient(blendStart, 0, blendEnd, 0);
    overlayMask.addColorStop(0, "rgba(0, 0, 0, 0)");
    overlayMask.addColorStop(1, "rgba(0, 0, 0, 1)");
    overlayCtx.globalCompositeOperation = "destination-in";
    overlayCtx.fillStyle = overlayMask;
    overlayCtx.fillRect(photoArea.x, photoArea.y, photoArea.w, photoArea.h);

    ctx.globalAlpha = state.blendStrength / 100;
    ctx.drawImage(overlayCanvas, 0, 0);
    ctx.globalAlpha = 1;
  }

  ctx.filter = "none";
  ctx.restore();
}

function drawCaption() {
  const text = state.caption;
  if (!text.trim()) return;

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const centerX = captionArea.x + captionArea.w / 2;
  const centerY = captionArea.y + captionArea.h / 2;

  if (autoFitInput.checked) {
    const layout = fitCaption(text);
    const originY = notesBodyCenterY - (layout.top + layout.bottom) / 2;
    for (const line of layout.lines) {
      drawRichLine(line.tokens, centerX + line.x, originY + line.y);
    }
  } else {
    const lines = wrapRichText(text, captionArea.w);
    const { advances, firstLineSize, totalHeight } = captionLineMetrics(lines);
    let y = centerY - totalHeight / 2 + firstLineSize * 0.82 + state.textOffsetY;
    lines.forEach((line, index) => {
      drawRichLine(line, centerX - lineWidth(line) / 2, y);
      y += advances[index];
    });
  }
  ctx.restore();
}

function fitCaption(text) {
  const maxWidth = captionArea.w - 2 * captionPadding;
  const maxHeight = captionArea.h - 2 * captionPadding;
  const largestSize = Math.max(state.textSize, ...state.textSizeRanges.map((range) => range.size));
  let low = 0;
  let high = Number(textSizeInput.max) / largestSize;
  const fits = (layout) => layout.width <= maxWidth && layout.bottom - layout.top <= maxHeight;
  const largest = measureCaption(text, maxWidth, high);
  if (fits(largest)) return largest;

  let best = measureCaption(text, maxWidth, high / 1024);
  for (let step = 0; step < 10; step++) {
    const scale = (low + high) / 2;
    const layout = measureCaption(text, maxWidth, scale);
    if (fits(layout)) {
      best = layout;
      low = scale;
    } else {
      high = scale;
    }
  }
  return best;
}

function measureCaption(text, maxWidth, scale) {
  const lines = wrapRichText(text, maxWidth, scale);
  const { advances } = captionLineMetrics(lines, state.textSize * scale);
  let top = Infinity;
  let bottom = -Infinity;
  let width = 0;
  let y = 0;

  const positionedLines = lines.map((tokens, index) => {
    const lineSize = lineMaxFontSize(tokens);
    let left = Infinity;
    let right = -Infinity;
    let x = 0;
    for (const token of tokens) {
      const metrics = measureText(token.text, token.fontSize);
      if (metrics.actualBoundingBoxAscent || metrics.actualBoundingBoxDescent) {
        const baseline = y + tokenOffsetY(token, lineSize);
        top = Math.min(top, baseline - metrics.actualBoundingBoxAscent);
        bottom = Math.max(bottom, baseline + metrics.actualBoundingBoxDescent);
        left = Math.min(left, x - metrics.actualBoundingBoxLeft);
        right = Math.max(right, x + metrics.actualBoundingBoxRight);
      }
      x += metrics.width;
    }
    const line = { tokens, x: Number.isFinite(left) ? -(left + right) / 2 : 0, y };
    width = Math.max(width, right - left);
    y += advances[index];
    return line;
  });

  return { lines: positionedLines, width, top: Number.isFinite(top) ? top : 0, bottom: Number.isFinite(bottom) ? bottom : 0 };
}


function updateTemplatePhotoCutoutMode() {
  if (!template.naturalWidth || !template.naturalHeight) return;

  const probeCanvas = document.createElement("canvas");
  probeCanvas.width = W;
  probeCanvas.height = H;
  const probeCtx = probeCanvas.getContext("2d", { willReadFrequently: true });
  probeCtx.drawImage(template, 0, 0, W, H);

  const sampleY = Math.min(photoArea.h - 1, Math.round(photoArea.h * 0.5));
  const sampleX = Math.round(W * 0.5);
  const alpha = probeCtx.getImageData(sampleX, sampleY, 1, 1).data[3];
  templatePhotoCutoutTransparent = alpha < 250;
}


function coverRect(srcW, srcH, destW, destH) {
  const scale = Math.max(destW / srcW, destH / srcH);
  return { w: srcW * scale, h: srcH * scale };
}

function wrapRichText(text, maxWidth, scale = 1) {
  if (!state.manualLines) return wrapParagraph(normalizeCaptionText(text), maxWidth, scale);

  const forcedLines = text.replace(/\r\n/g, "\n").split("\n");
  const lines = [];
  let sourceStart = 0;

  for (const forcedLine of forcedLines) {
    const lineText = forcedLine.replace(/[^\S\n]+/g, " ").trim();
    const trimOffset = forcedLine.search(/\S/);
    if (!lineText) {
      lines.push([]);
      sourceStart += forcedLine.length + 1;
      continue;
    }
    lines.push(...wrapParagraph({ text: lineText, sourceStart: sourceStart + Math.max(trimOffset, 0) }, maxWidth, scale));
    sourceStart += forcedLine.length + 1;
  }

  return lines.length ? lines : [[makeToken("Your caption", false, 0, 0, scale)]];
}

function normalizeCaptionText(text) {
  const match = text.match(/\S(?:[\s\S]*\S)?/);
  if (!match) return { text: "", sourceStart: 0 };
  return { text: match[0].replace(/\s+/g, " "), sourceStart: match.index };
}

function wrapParagraph(paragraph, maxWidth, scale) {
  const tokens = tokenizeSegments(parseMarkdownSegments(paragraph.text, paragraph.sourceStart), scale);
  const lines = [];
  let line = [];
  let width = 0;
  let needsSpace = false;

  for (const token of tokens) {
    if (token.text === " ") {
      needsSpace = line.length > 0;
      continue;
    }

    const pieces = splitLongToken(token, maxWidth);
    for (const piece of pieces) {
      const spaceToken = makeToken(" ", false, piece.sourceStart, piece.sourceEnd, scale);
      const spaceWidth = needsSpace && line.length ? measureToken(spaceToken) : 0;
      const pieceWidth = measureToken(piece);

      if (line.length && width + spaceWidth + pieceWidth > maxWidth) {
        lines.push(line);
        line = [];
        width = 0;
        needsSpace = false;
      }

      if (needsSpace && line.length) {
        line.push(spaceToken);
        width += spaceWidth;
      }

      line.push(piece);
      width += pieceWidth;
      needsSpace = false;
    }
  }

  if (line.length) lines.push(line);
  return lines;
}

function parseMarkdownSegments(text, sourceStart = 0) {
  if (!state.markdown) return [{ text, highlight: false, sourceStart, sourceEnd: sourceStart + text.length }];

  const segments = [];
  const emphasisPattern = /(\*\*|__|\*|_)([^*_]+?)\1/g;
  let cursor = 0;
  let match;

  while ((match = emphasisPattern.exec(text)) !== null) {
    if (match.index > cursor) {
      segments.push({ text: text.slice(cursor, match.index), highlight: false, sourceStart: sourceStart + cursor, sourceEnd: sourceStart + match.index });
    }
    segments.push({
      text: match[2],
      highlight: true,
      sourceStart: sourceStart + match.index + match[1].length,
      sourceEnd: sourceStart + match.index + match[1].length + match[2].length,
    });
    cursor = match.index + match[0].length;
  }

  if (cursor < text.length) segments.push({ text: text.slice(cursor), highlight: false, sourceStart: sourceStart + cursor, sourceEnd: sourceStart + text.length });
  return segments.filter((segment) => segment.text.length);
}

function findNextEmphasisMarker(text, cursor) {
  const star = text.indexOf("*", cursor);
  const underscore = text.indexOf("_", cursor);
  if (star === -1) return underscore;
  if (underscore === -1) return star;
  return Math.min(star, underscore);
}

function emphasisMarkerAt(text, index) {
  const char = text[index];
  return text[index + 1] === char ? char + char : char;
}

function tokenizeSegments(segments, scale) {
  return segments.flatMap((segment) => {
    let cursor = 0;
    return segment.text
      .split(/(\s+)/)
      .filter(Boolean)
      .map((part) => {
        const sourceStart = segment.sourceStart + cursor;
        cursor += part.length;
        const isSpace = /\s+/.test(part);
        return makeToken(isSpace ? " " : part, segment.highlight && !isSpace, sourceStart, sourceStart + part.length, scale);
      });
  });
}

function makeToken(text, highlight, sourceStart, sourceEnd, scale) {
  const lineHeightRange = latestRangeForPosition(state.lineHeightRanges, sourceStart, sourceEnd);
  return {
    text,
    highlight,
    sourceStart,
    sourceEnd,
    fontSize: textSizeForRange(sourceStart, sourceEnd) * scale,
    lineHeight: lineHeightRange?.lineHeight || state.lineHeight,
    hasLineHeightOverride: Boolean(lineHeightRange),
  };
}

function textSizeForRange(sourceStart, sourceEnd) {
  const range = latestRangeForPosition(state.textSizeRanges, sourceStart, sourceEnd);
  return range?.size || state.textSize;
}

function latestRangeForPosition(ranges, sourceStart, sourceEnd) {
  const midpoint = sourceStart + Math.max(0, sourceEnd - sourceStart) / 2;
  return [...ranges].reverse().find((item) => midpoint >= item.start && midpoint < item.end);
}

function splitLongToken(token, maxWidth) {
  if (measureToken(token) <= maxWidth) return [token];

  const pieces = [];
  let piece = "";
  for (const char of token.text) {
    if (measureText(piece + char, token.fontSize).width <= maxWidth) {
      piece += char;
    } else {
      if (piece) pieces.push({ ...token, text: piece });
      piece = char;
    }
  }

  if (piece) pieces.push({ ...token, text: piece });
  return pieces;
}

function drawRichLine(line, x, y) {
  const lineFontSize = lineMaxFontSize(line);

  for (const token of line) {
    const tokenY = y + tokenOffsetY(token, lineFontSize);
    if (token.highlight) {
      drawGreenText(token, x, tokenY);
    } else {
      setCaptionFont(token.fontSize);
      ctx.fillStyle = captionWhite;
      ctx.fillText(token.text, x, tokenY);
    }
    x += measureToken(token);
  }
}

function lineMaxFontSize(line) {
  return line.length ? Math.max(...line.map((token) => token.fontSize || state.textSize)) : state.textSize;
}

function tokenOffsetY(token, lineFontSize) {
  const fontSize = token.fontSize || state.textSize;
  const top = Math.round((fontSize - lineFontSize) * 0.82);
  return token.hasLineHeightOverride ? top + Math.round((token.lineHeight - state.lineHeight) * fontSize) : top;
}

function drawGreenText(token, x, y) {
  const text = token.text;
  const fontSize = token.fontSize || state.textSize;

  ctx.save();
  setCaptionFont(fontSize);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.filter = "none";
  ctx.shadowBlur = 0;
  ctx.fillStyle = logoGreen;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function setCaptionFont(fontSize, italic = false) {
  ctx.font = `${italic ? "italic " : ""}700 ${fontSize}px ${captionFont}`;
}

function lineWidth(line) {
  return line.reduce((sum, token) => sum + measureToken(token), 0);
}

function captionLineMetrics(lines, emptyLineSize = state.textSize) {
  const lineSizes = lines.map((line) => (line.length ? lineMaxFontSize(line) : emptyLineSize));
  const lineHeights = lines.map((line) => (line.length ? Math.min(...line.map((token) => (token.hasLineHeightOverride ? state.lineHeight : token.lineHeight || state.lineHeight))) : state.lineHeight));
  const advances = lines.map((_, index) => {
    if (index === lines.length - 1) return 0;
    const nextSize = Math.max(lineSizes[index], lineSizes[index + 1]);
    const nextHeight = Math.min(lineHeights[index], lineHeights[index + 1]);
    return Math.round(nextSize * nextHeight);
  });
  return {
    firstLineSize: lineSizes[0] || emptyLineSize,
    advances,
    totalHeight: advances.reduce((sum, advance) => sum + advance, lineSizes.at(-1) || emptyLineSize),
  };
}

function measureToken(token) {
  return measureText(token.text, token.fontSize || state.textSize).width;
}

function measureText(text, fontSize = state.textSize, italic = false) {
  ctx.save();
  setCaptionFont(fontSize, italic);
  const metrics = ctx.measureText(text);
  ctx.restore();
  return metrics;
}

function syncCaptionControls() {
  for (const input of [textSizeInput, textOffsetYInput]) {
    input.disabled = autoFitInput.checked;
    document.querySelector(`[data-reset="${input.id}"]`).disabled = input.disabled;
  }
}

function syncPositionControls() {
  const isSecond = state.dualPhoto && state.activeImage === "image2";
  zoomInput.value = String(isSecond ? state.zoom2 : state.zoom);
  offsetXInput.value = String(Math.round(isSecond ? state.offsetX2 : state.offsetX));
  offsetYInput.value = String(Math.round(isSecond ? state.offsetY2 : state.offsetY));
}

function handleActiveImageChange() {
  state.activeImage = activeImageInput.value;
  syncPositionControls();
  draw();
}

function currentTextSelection() {
  const start = captionInput.selectionStart;
  const end = captionInput.selectionEnd;
  if (start === end) return null;
  return { start: Math.min(start, end), end: Math.max(start, end) };
}

function rememberTextSelection() {
  state.selectedTextRange = currentTextSelection();
}

function handleTextSizeInput() {
  applySelectedRangeControl({
    input: textSizeInput,
    rangesKey: "textSizeRanges",
    stateKey: "textSize",
    valueKey: "size",
  });
}

function handleLineHeightInput() {
  applySelectedRangeControl({
    input: lineHeightInput,
    rangesKey: "lineHeightRanges",
    stateKey: "lineHeight",
    valueKey: "lineHeight",
  });
}

function applySelectedRangeControl({ input, rangesKey, stateKey, valueKey }) {
  state.caption = captionInput.value;
  const selectedRange = currentTextSelection() || state.selectedTextRange;

  if (!selectedRange) {
    state[stateKey] = Number(input.value);
    state[rangesKey] = [];
    updateFromControls();
    return;
  }

  const { start, end } = selectedRange;
  state.selectedTextRange = selectedRange;
  state[rangesKey] = [
    ...state[rangesKey].filter((range) => range.end <= start || range.start >= end),
    { start, end, [valueKey]: Number(input.value) },
  ];
  draw();
}

function updateFromControls() {
  state.caption = captionInput.value;
  if (!state.selectedTextRange) {
    state.textSize = Number(textSizeInput.value);
    state.lineHeight = Number(lineHeightInput.value);
  }
  state.textOffsetY = Number(textOffsetYInput.value);
  const useSecond = state.dualPhoto && state.activeImage === "image2";
  if (useSecond) state.zoom2 = Number(zoomInput.value);
  else state.zoom = Number(zoomInput.value);
  if (useSecond) {
    state.offsetX2 = Number(offsetXInput.value);
    state.offsetY2 = Number(offsetYInput.value);
  } else {
    state.offsetX = Number(offsetXInput.value);
    state.offsetY = Number(offsetYInput.value);
  }
  state.blendLocation = Number(blendLocationInput.value);
  state.blendStrength = Number(blendStrengthInput.value);
  state.mono = monoInput.checked;
  state.markdown = markdownInput.checked;
  state.manualLines = manualLinesInput.checked;
  state.dualPhoto = dualPhotoInput.checked;
  if (!state.dualPhoto && state.activeImage === "image2") {
    state.activeImage = "image";
    activeImageInput.value = "image";
  }
  draw();
}

function resetAdjustments() {
  textOffsetYInput.value = "0";
  lineHeightInput.value = lineHeightInput.defaultValue;
  state.selectedTextRange = null;
  state.textSizeRanges = [];
  state.lineHeightRanges = [];
  zoomInput.value = "1";
  offsetXInput.value = "0";
  offsetYInput.value = "0";
  state.zoom = 1;
  state.zoom2 = 1;
  state.offsetX2 = 0;
  state.offsetY2 = 0;
  blendLocationInput.value = "50";
  blendStrengthInput.value = "100";
  updateFromControls();
}

function resetSingleControl(controlId) {
  const control = document.querySelector(`#${controlId}`);
  if (!control) return;
  const defaults = {
    textSizeInput: "58",
    textOffsetYInput: "0",
    lineHeightInput: lineHeightInput.defaultValue,
    zoomInput: "1",
    offsetXInput: "0",
    offsetYInput: "0",
    blendLocationInput: "50",
    blendStrengthInput: "100",
  };
  if (controlId === "offsetXInput") {
    if (state.dualPhoto && state.activeImage === "image2") state.offsetX2 = 0;
    else state.offsetX = 0;
    syncPositionControls();
    draw();
    return;
  }

  if (controlId === "offsetYInput") {
    if (state.dualPhoto && state.activeImage === "image2") state.offsetY2 = 0;
    else state.offsetY = 0;
    syncPositionControls();
    draw();
    return;
  }
  if (controlId === "zoomInput") {
    if (state.dualPhoto && state.activeImage === "image2") state.zoom2 = 1;
    else state.zoom = 1;
    syncPositionControls();
    draw();
    return;
  }

  control.value = defaults[controlId] || "0";
  if (controlId === "textSizeInput" || controlId === "lineHeightInput") {
    state.selectedTextRange = null;
    if (controlId === "textSizeInput") {
      state.textSizeRanges = [];
      state.textSize = Number(control.value);
    } else {
      state.lineHeightRanges = [];
      state.lineHeight = Number(control.value);
    }
  }
  updateFromControls();
}

async function loadImage(file, target = "image") {
  if (!file) return;
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = () => {
    URL.revokeObjectURL(url);
    state[target] = image;
    shareButton.disabled = !navigator.canShare;
    draw();
  };
  image.src = url;
}

function exportBlob() {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png", 0.98);
  });
}

function triggerDownload(url, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = url;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

async function saveImage() {
  const blob = await exportBlob();
  if (!blob) return;

  const objectUrl = URL.createObjectURL(blob);
  triggerDownload(objectUrl, `rage-ctrl-${Date.now()}.png`);
  setTimeout(() => URL.revokeObjectURL(objectUrl), 2000);
}

async function shareImage() {
  const blob = await exportBlob();
  const file = new File([blob], "rage-ctrl.png", { type: "image/png" });

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: "RageCTRL" });
    return;
  }

  await saveImage();
}

function pointFromEvent(event) {
  const touch = event.touches?.[0];
  const point = touch || event;
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((point.clientX - rect.left) / rect.width) * W,
    y: ((point.clientY - rect.top) / rect.height) * H,
  };
}

function startDrag(event) {
  if (!state.image) return;
  if (event.pointerType === "touch") return;
  state.dragging = true;
  state.lastPoint = pointFromEvent(event);
}

function moveDrag(event) {
  if (event.pointerType === "touch") return;
  if (!state.dragging || !state.lastPoint) return;
  event.preventDefault();
  const point = pointFromEvent(event);
  const dx = point.x - state.lastPoint.x;
  const dy = point.y - state.lastPoint.y;
  const useSecond = state.dualPhoto && state.activeImage === "image2";
  if (useSecond) {
    state.offsetX2 = clamp(state.offsetX2 + dx, Number(offsetXInput.min), Number(offsetXInput.max));
    state.offsetY2 = clamp(state.offsetY2 + dy, Number(offsetYInput.min), Number(offsetYInput.max));
  } else {
    state.offsetX = clamp(state.offsetX + dx, Number(offsetXInput.min), Number(offsetXInput.max));
    state.offsetY = clamp(state.offsetY + dy, Number(offsetYInput.min), Number(offsetYInput.max));
  }
  syncPositionControls();
  state.lastPoint = point;
  draw();
}

function endDrag() {
  state.dragging = false;
  state.lastPoint = null;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

imageInput.addEventListener("change", (event) => loadImage(event.target.files?.[0], "image"));
imageInput2.addEventListener("change", (event) => loadImage(event.target.files?.[0], "image2"));
captionInput.addEventListener("input", () => {
  state.selectedTextRange = currentTextSelection();
  state.textSizeRanges = state.textSizeRanges.filter((range) => range.start < captionInput.value.length);
  state.lineHeightRanges = state.lineHeightRanges.filter((range) => range.start < captionInput.value.length);
  updateFromControls();
});
captionInput.addEventListener("select", rememberTextSelection);
captionInput.addEventListener("keyup", rememberTextSelection);
captionInput.addEventListener("mouseup", rememberTextSelection);
autoFitInput.addEventListener("change", () => {
  syncCaptionControls();
  draw();
});
textSizeInput.addEventListener("input", handleTextSizeInput);
textOffsetYInput.addEventListener("input", updateFromControls);
lineHeightInput.addEventListener("input", handleLineHeightInput);
zoomInput.addEventListener("input", updateFromControls);
offsetXInput.addEventListener("input", updateFromControls);
offsetYInput.addEventListener("input", updateFromControls);
blendLocationInput.addEventListener("input", updateFromControls);
blendStrengthInput.addEventListener("input", updateFromControls);
monoInput.addEventListener("change", updateFromControls);
markdownInput.addEventListener("change", updateFromControls);
manualLinesInput.addEventListener("change", updateFromControls);
dualPhotoInput.addEventListener("change", updateFromControls);
activeImageInput.addEventListener("change", handleActiveImageChange);
downloadButton.addEventListener("click", saveImage);
shareButton.addEventListener("click", shareImage);
resetButton.addEventListener("click", resetAdjustments);
template.addEventListener("load", () => {
  updateTemplatePhotoCutoutMode();
  draw();
});
document.querySelectorAll("[data-reset]").forEach((button) => {
  button.addEventListener("click", () => resetSingleControl(button.dataset.reset));
});

if (document.fonts) {
  document.fonts.ready.then(draw);
  document.fonts.load(`700 48px ${captionFont}`).then(draw);
}

if (navigator.canShare) shareButton.disabled = false;

syncPositionControls();
syncCaptionControls();

if (window.PointerEvent) {
  canvas.addEventListener("pointerdown", startDrag);
  canvas.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", endDrag);
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  });
}

draw();
