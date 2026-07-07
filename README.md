# Vue Image Editor

A small browser-based image editor for a print-preparation style workflow. The app keeps the uploaded image immutable, stores edits as operations, renders previews live, and exports both the edited image and a replayable JSON recipe.

## Author

Work completed by Yevhenii Dzhulai  
evgeniydzhulay@gmail.com

## Stack

- Vue 3 + TypeScript
- Vuetify 3
- Pinia
- Vite
- Vitest
- ESLint + Prettier

## Run

```bash
npm i
npm run dev
```

## Quality checks

```bash
npm run lint
npm run test
npm run build
npm run format:check
```

## Features

- Load an image by file picker or drag and drop.
- Crop with a draggable crop rectangle over the uploaded image.
- Live brightness, contrast, and saturation sliders.
- Bonus filters: greyscale, sepia, and invert.
- Original preview toggle and full reset.
- Download the rendered image.
- Download the operations JSON alongside the image.

## Non-destructive model

The source image is stored once as `ImageSource` and never overwritten. UI state contains only:

- `crop`: pixel coordinates in the original image space.
- `adjustments`: brightness, contrast, and saturation as percentages.
- `filter`: a named optional filter.

The preview uses the same CSS filter expression as the canvas export. Export draws from the original image into a fresh canvas using the active crop and filter state.

The JSON export is versioned and intentionally simple:

```json
{
  "version": 1,
  "source": {
    "fileName": "poster.png",
    "width": 1200,
    "height": 800,
    "mimeType": "image/png"
  },
  "operations": [
    { "type": "crop", "x": 10, "y": 20, "width": 400, "height": 300, "unit": "px" },
    { "type": "adjust", "brightness": 115, "contrast": 95, "saturation": 130, "unit": "percent" },
    { "type": "filter", "name": "sepia" }
  ]
}
```

Replaying means loading the original source, applying the crop first, then the adjustment/filter operation in order. Keeping crop coordinates in source pixels avoids ambiguity across screen sizes.

## Trade-offs

- The crop tool is custom instead of using cropperjs. That keeps the operation model transparent for this task, but a production editor would likely add handles, keyboard nudging, zoom, and aspect-ratio presets.
- Canvas export targets PNG for predictable output. Preserving the original mime type could be added, but PNG is a safe default for edited raster output.
