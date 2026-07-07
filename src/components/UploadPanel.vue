<script setup lang="ts">
import { ref } from 'vue';

import { useEditorStore } from '@/stores/editor';

const editor = useEditorStore();
const isDragging = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

async function handleFiles(input: File | File[] | FileList | null): Promise<void> {
  const file = Array.isArray(input) ? input[0] : input instanceof FileList ? input[0] : input;

  if (!file) {
    return;
  }

  if (!file.type.startsWith('image/')) {
    editor.error = 'Please choose an image file.';
    return;
  }

  await editor.loadFile(file);
}

function onDrop(event: DragEvent): void {
  isDragging.value = false;
  void handleFiles(event.dataTransfer?.files ?? null);
}

function openFilePicker(): void {
  fileInput.value?.click();
}

function onNativeFileChange(event: Event): void {
  const input = event.target as HTMLInputElement;
  void handleFiles(input.files);
  input.value = '';
}
</script>

<template>
  <section
    class="upload-panel"
    :class="{ 'upload-panel--active': isDragging }"
    @dragover.prevent="isDragging = true"
    @dragleave.prevent="isDragging = false"
    @drop.prevent="onDrop"
  >
    <div class="upload-copy">
      <v-chip color="primary" variant="tonal" size="small" prepend-icon="mdi-layers-outline">
        Non-destructive pipeline
      </v-chip>
      <h2>Prepare an image for output</h2>
      <p>
        Crop, tune color, compare with the original, and export the result with replayable
        operations.
      </p>

      <div class="upload-feature-grid" aria-label="Editor capabilities">
        <div class="upload-feature">
          <v-icon icon="mdi-crop" />
          <span>Crop</span>
        </div>
        <div class="upload-feature">
          <v-icon icon="mdi-tune-variant" />
          <span>Adjust</span>
        </div>
        <div class="upload-feature">
          <v-icon icon="mdi-filter-outline" />
          <span>Filters</span>
        </div>
        <div class="upload-feature">
          <v-icon icon="mdi-code-json" />
          <span>JSON</span>
        </div>
      </div>
    </div>

    <div class="drop-zone">
      <div class="drop-zone__icon">
        <v-icon icon="mdi-cloud-upload-outline" size="54" />
      </div>

      <div>
        <p class="panel-label">Drag and drop</p>
        <h3>Drop image here</h3>
        <span>PNG, JPG, WebP, or SVG</span>
      </div>

      <input
        ref="fileInput"
        class="upload-input-native"
        type="file"
        accept="image/*"
        @change="onNativeFileChange"
      />

      <v-btn
        class="upload-input"
        color="primary"
        variant="tonal"
        prepend-icon="mdi-image-search-outline"
        @click="openFilePicker"
      >
        Choose image
      </v-btn>
    </div>

    <div class="upload-side">
      <div>
        <strong>Original stays untouched</strong>
        <span>Preview and export are derived from the source each time.</span>
      </div>
      <div>
        <strong>Operations are explicit</strong>
        <span>Crop, adjustments, and filters are exported as JSON.</span>
      </div>
    </div>

    <v-alert
      v-if="editor.error"
      class="upload-error"
      type="error"
      variant="tonal"
      density="compact"
    >
      {{ editor.error }}
    </v-alert>
  </section>
</template>
