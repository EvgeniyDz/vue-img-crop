import type {
  Adjustments,
  CropRect,
  Dimensions,
  ExportRecipe,
  FilterName,
  ImageOperation,
  ImageSource,
} from '@/types/editor';

export const DEFAULT_ADJUSTMENTS: Adjustments = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
};

export const DEFAULT_FILTER: FilterName = 'none';

export function fullImageCrop(dimensions: Dimensions): CropRect {
  return {
    x: 0,
    y: 0,
    width: dimensions.width,
    height: dimensions.height,
  };
}

export function clampCrop(crop: CropRect, dimensions: Dimensions): CropRect {
  const width = Math.max(1, Math.min(Math.round(crop.width), dimensions.width));
  const height = Math.max(1, Math.min(Math.round(crop.height), dimensions.height));
  const x = Math.max(0, Math.min(Math.round(crop.x), dimensions.width - width));
  const y = Math.max(0, Math.min(Math.round(crop.y), dimensions.height - height));

  return { x, y, width, height };
}

// Preview and export share this CSS filter string, so the on-screen result matches the canvas render path.
export function buildCssFilter(adjustments: Adjustments, filter: FilterName): string {
  const effects = [
    `brightness(${adjustments.brightness}%)`,
    `contrast(${adjustments.contrast}%)`,
    `saturate(${adjustments.saturation}%)`,
  ];

  if (filter === 'grayscale') {
    effects.push('grayscale(100%)');
  }

  if (filter === 'sepia') {
    effects.push('sepia(100%)');
  }

  if (filter === 'invert') {
    effects.push('invert(100%)');
  }

  return effects.join(' ');
}

// Operations are ordered exactly as they are replayed: crop first, then color adjustments, then the optional visual filter.
export function buildOperations(
  crop: CropRect,
  adjustments: Adjustments,
  filter: FilterName,
): ImageOperation[] {
  const operations: ImageOperation[] = [
    {
      type: 'crop',
      x: crop.x,
      y: crop.y,
      width: crop.width,
      height: crop.height,
      unit: 'px',
    },
  ];

  if (
    adjustments.brightness !== DEFAULT_ADJUSTMENTS.brightness ||
    adjustments.contrast !== DEFAULT_ADJUSTMENTS.contrast ||
    adjustments.saturation !== DEFAULT_ADJUSTMENTS.saturation
  ) {
    operations.push({
      type: 'adjust',
      brightness: adjustments.brightness,
      contrast: adjustments.contrast,
      saturation: adjustments.saturation,
      unit: 'percent',
    });
  }

  if (filter !== DEFAULT_FILTER) {
    operations.push({
      type: 'filter',
      name: filter,
    });
  }

  return operations;
}

export function buildExportRecipe(
  source: ImageSource,
  crop: CropRect,
  adjustments: Adjustments,
  filter: FilterName,
): ExportRecipe {
  return {
    version: 1,
    source: {
      fileName: source.fileName,
      width: source.width,
      height: source.height,
      mimeType: source.mimeType,
    },
    operations: buildOperations(crop, adjustments, filter),
  };
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function loadImageFromFile(file: File): Promise<ImageSource> {
  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadHtmlImage(dataUrl);

  return {
    dataUrl,
    fileName: file.name,
    width: image.naturalWidth,
    height: image.naturalHeight,
    mimeType: file.type || 'image/png',
  };
}

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Unable to load image.'));
    image.src = src;
  });
}

export async function renderEditedImage(
  source: ImageSource,
  crop: CropRect,
  adjustments: Adjustments,
  filter: FilterName,
  mimeType = 'image/png',
): Promise<Blob> {
  const image = await loadHtmlImage(source.dataUrl);
  const safeCrop = clampCrop(crop, source);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');

  if (!context) {
    throw new Error('Canvas rendering is not supported in this browser.');
  }

  canvas.width = safeCrop.width;
  canvas.height = safeCrop.height;

  // JPEG has no alpha channel, so transparent pixels are flattened onto white before drawing the edited source.
  if (mimeType === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  // The crop is sampled from the immutable source image, with the same filter expression used by live preview.
  context.filter = buildCssFilter(adjustments, filter);
  context.drawImage(
    image,
    safeCrop.x,
    safeCrop.y,
    safeCrop.width,
    safeCrop.height,
    0,
    0,
    safeCrop.width,
    safeCrop.height,
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
        return;
      }

      reject(new Error('Unable to export image.'));
    }, mimeType);
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}
