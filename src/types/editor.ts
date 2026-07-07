export type FilterName = 'none' | 'grayscale' | 'sepia' | 'invert';
export type ExportFormat = 'png' | 'jpeg' | 'webp';

export interface Dimensions {
  width: number;
  height: number;
}

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Adjustments {
  brightness: number;
  contrast: number;
  saturation: number;
}

export interface ImageSource {
  dataUrl: string;
  fileName: string;
  width: number;
  height: number;
  mimeType: string;
}

export type ImageOperation =
  | {
      type: 'crop';
      x: number;
      y: number;
      width: number;
      height: number;
      unit: 'px';
    }
  | {
      type: 'adjust';
      brightness: number;
      contrast: number;
      saturation: number;
      unit: 'percent';
    }
  | {
      type: 'filter';
      name: FilterName;
    };

export interface ExportRecipe {
  version: 1;
  source: {
    fileName: string;
    width: number;
    height: number;
    mimeType: string;
  };
  operations: ImageOperation[];
}
