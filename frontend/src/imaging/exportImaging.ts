import type { Palette } from "../visual/cellVisual";
import type { ImagingResult } from "./types";

export interface ImagingExportLabels {
  headline: string;
  lines: string[];
  tumorName: string;
  fieldName: string;
  credit: string;
  rtl: boolean;
  fontFamily: string;
}

const WIDTH = 1200;
const MARGIN = 48;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image could not be loaded"));
    image.src = url;
  });
}

/** Draws the CT image, the marked areas, the findings and the honesty labels into a PNG. */
export async function renderImagingImage(
  result: ImagingResult,
  palette: Palette,
  labels: ImagingExportLabels,
): Promise<Blob> {
  const image = await loadImage(result.image_url);
  const imageWidth = 640;
  const imageHeight = (imageWidth * image.naturalHeight) / image.naturalWidth;
  const height = 150 + imageHeight + 190;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.direction = labels.rtl ? "rtl" : "ltr";
  ctx.textAlign = labels.rtl ? "right" : "left";
  const anchor = labels.rtl ? WIDTH - MARGIN : MARGIN;

  ctx.fillStyle = palette.surface;
  ctx.fillRect(0, 0, WIDTH, height);
  ctx.fillStyle = palette.text;
  ctx.font = `700 36px ${labels.fontFamily}`;
  ctx.fillText(labels.headline, anchor, 64, WIDTH - MARGIN * 2);
  ctx.font = `500 24px ${labels.fontFamily}`;
  labels.lines.forEach((line, index) => ctx.fillText(line, anchor, 108 + index * 32, WIDTH - MARGIN * 2));

  const left = (WIDTH - imageWidth) / 2;
  const top = 150;
  ctx.drawImage(image, left, top, imageWidth, imageHeight);
  for (const region of result.regions) {
    const x = left + region.x * imageWidth;
    const y = top + region.y * imageHeight;
    const w = region.w * imageWidth;
    const h = region.h * imageHeight;
    if (region.kind === "tumor") {
      ctx.fillStyle = `${palette.states.cancer}40`;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = palette.states.cancer;
      ctx.lineWidth = 4;
      ctx.setLineDash([]);
      ctx.strokeRect(x, y, w, h);
    } else {
      ctx.strokeStyle = palette.states.healthy;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([10, 7]);
      ctx.strokeRect(x, y, w, h);
      ctx.setLineDash([]);
    }
  }

  ctx.textAlign = labels.rtl ? "right" : "left";
  const legendTop = top + imageHeight + 40;
  ctx.fillStyle = palette.states.cancer;
  ctx.fillRect(anchor - (labels.rtl ? 28 : 0), legendTop - 20, 28, 28);
  ctx.fillStyle = palette.text;
  ctx.font = `500 22px ${labels.fontFamily}`;
  ctx.fillText(labels.tumorName, labels.rtl ? anchor - 40 : anchor + 40, legendTop, 480);
  ctx.strokeStyle = palette.states.healthy;
  ctx.setLineDash([6, 4]);
  ctx.strokeRect(anchor - (labels.rtl ? 28 : 0), legendTop + 22, 28, 28);
  ctx.setLineDash([]);
  ctx.fillText(labels.fieldName, labels.rtl ? anchor - 40 : anchor + 40, legendTop + 44, 480);

  ctx.fillStyle = palette.text;
  ctx.font = `400 18px ${labels.fontFamily}`;
  ctx.fillText(labels.credit, anchor, legendTop + 110, WIDTH - MARGIN * 2);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Could not create image"))), "image/png");
  });
}
