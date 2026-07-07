import { computed, ref } from 'vue';
import { defineStore } from 'pinia';

import type { Adjustments, CropRect, ExportFormat, FilterName, ImageSource } from '@/types/editor';
import {
  DEFAULT_ADJUSTMENTS,
  DEFAULT_FILTER,
  buildCssFilter,
  buildExportRecipe,
  downloadBlob,
  fullImageCrop,
  loadImageFromFile,
  renderEditedImage,
} from '@/utils/imagePipeline';

const EXPORT_MIME_TYPES: Record<ExportFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export const useEditorStore = defineStore('editor', () => {
  const source = ref<ImageSource | null>(null);
  const crop = ref<CropRect | null>(null);
  const adjustments = ref<Adjustments>({ ...DEFAULT_ADJUSTMENTS });
  const filter = ref<FilterName>(DEFAULT_FILTER);
  const exportFormat = ref<ExportFormat>('png');
  const showOriginal = ref(false);
  const isExporting = ref(false);
  const error = ref<string | null>(null);

  const hasImage = computed(() => Boolean(source.value));
  const activeCrop = computed(() => {
    if (!source.value) {
      return null;
    }

    return crop.value ?? fullImageCrop(source.value);
  });

  const previewFilter = computed(() =>
    showOriginal.value ? 'none' : buildCssFilter(adjustments.value, filter.value),
  );

  const exportMimeType = computed(() => EXPORT_MIME_TYPES[exportFormat.value]);

  const recipe = computed(() => {
    if (!source.value || !activeCrop.value) {
      return null;
    }

    return buildExportRecipe(source.value, activeCrop.value, adjustments.value, filter.value);
  });

  async function loadFile(file: File): Promise<void> {
    error.value = null;
    const loaded = await loadImageFromFile(file);
    source.value = loaded;
    crop.value = fullImageCrop(loaded);
    resetAdjustments();
    showOriginal.value = false;
  }

  function updateCrop(nextCrop: CropRect): void {
    crop.value = nextCrop;
  }

  function resetAdjustments(): void {
    adjustments.value = { ...DEFAULT_ADJUSTMENTS };
    filter.value = DEFAULT_FILTER;
  }

  function resetAllEdits(): void {
    if (source.value) {
      crop.value = fullImageCrop(source.value);
    }

    resetAdjustments();
    showOriginal.value = false;
  }

  async function exportImage(): Promise<void> {
    if (!source.value || !activeCrop.value) {
      return;
    }

    isExporting.value = true;
    error.value = null;

    try {
      const blob = await renderEditedImage(
        source.value,
        activeCrop.value,
        adjustments.value,
        filter.value,
        exportMimeType.value,
      );
      downloadBlob(blob, withSuffix(source.value.fileName, 'edited', exportFormat.value));
    } catch (unknownError) {
      error.value =
        unknownError instanceof Error ? unknownError.message : 'Unable to export image.';
    } finally {
      isExporting.value = false;
    }
  }

  function exportRecipe(): void {
    if (!recipe.value || !source.value) {
      return;
    }

    const blob = new Blob([JSON.stringify(recipe.value, null, 2)], {
      type: 'application/json',
    });
    downloadBlob(blob, withSuffix(source.value.fileName, 'operations', 'json'));
  }

  return {
    source,
    crop,
    adjustments,
    filter,
    exportFormat,
    showOriginal,
    isExporting,
    error,
    hasImage,
    activeCrop,
    previewFilter,
    exportMimeType,
    recipe,
    loadFile,
    updateCrop,
    resetAdjustments,
    resetAllEdits,
    exportImage,
    exportRecipe,
  };
});

function withSuffix(fileName: string, suffix: string, extension: string): string {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  return `${baseName}-${suffix}.${extension}`;
}
