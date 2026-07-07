import { describe, expect, it } from 'vitest';

import type { Adjustments, ImageSource } from '@/types/editor';
import {
  DEFAULT_ADJUSTMENTS,
  buildCssFilter,
  buildExportRecipe,
  buildOperations,
  clampCrop,
  fullImageCrop,
} from '@/utils/imagePipeline';

const source: ImageSource = {
  dataUrl: 'data:image/png;base64,abc',
  fileName: 'poster.png',
  width: 1200,
  height: 800,
  mimeType: 'image/png',
};

describe('image pipeline', () => {
  it('builds a full-image crop from dimensions', () => {
    expect(fullImageCrop(source)).toEqual({ x: 0, y: 0, width: 1200, height: 800 });
  });

  it('clamps crop values to the source bounds', () => {
    expect(clampCrop({ x: 1100, y: -50, width: 400, height: 2000 }, source)).toEqual({
      x: 800,
      y: 0,
      width: 400,
      height: 800,
    });
  });

  it('models only meaningful operations in order', () => {
    const adjustments: Adjustments = { brightness: 118, contrast: 93, saturation: 140 };

    expect(
      buildOperations({ x: 10, y: 20, width: 300, height: 240 }, adjustments, 'sepia'),
    ).toEqual([
      { type: 'crop', x: 10, y: 20, width: 300, height: 240, unit: 'px' },
      { type: 'adjust', brightness: 118, contrast: 93, saturation: 140, unit: 'percent' },
      { type: 'filter', name: 'sepia' },
    ]);
  });

  it('omits no-op adjustments and filters from the recipe', () => {
    expect(buildOperations(fullImageCrop(source), DEFAULT_ADJUSTMENTS, 'none')).toEqual([
      { type: 'crop', x: 0, y: 0, width: 1200, height: 800, unit: 'px' },
    ]);
  });

  it('uses the same filter expression for preview and canvas export', () => {
    expect(buildCssFilter({ brightness: 120, contrast: 80, saturation: 105 }, 'grayscale')).toBe(
      'brightness(120%) contrast(80%) saturate(105%) grayscale(100%)',
    );
  });

  it('exports a replayable recipe with source metadata', () => {
    expect(
      buildExportRecipe(
        source,
        { x: 5, y: 8, width: 90, height: 60 },
        DEFAULT_ADJUSTMENTS,
        'invert',
      ),
    ).toMatchInlineSnapshot(`
      {
        "operations": [
          {
            "height": 60,
            "type": "crop",
            "unit": "px",
            "width": 90,
            "x": 5,
            "y": 8,
          },
          {
            "name": "invert",
            "type": "filter",
          },
        ],
        "source": {
          "fileName": "poster.png",
          "height": 800,
          "mimeType": "image/png",
          "width": 1200,
        },
        "version": 1,
      }
    `);
  });
});
