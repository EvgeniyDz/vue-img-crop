<script setup lang="ts">
import { computed } from 'vue';
import { storeToRefs } from 'pinia';

import type { ExportFormat } from '@/types/editor';
import { useEditorStore } from '@/stores/editor';

const editor = useEditorStore();
const { activeCrop, error, exportFormat, isExporting, recipe } = storeToRefs(editor);

const exportFormats: Array<{
  title: string;
  value: ExportFormat;
  icon: string;
  shortLabel: string;
}> = [
  { title: 'PNG', value: 'png', icon: 'mdi-file-png-box', shortLabel: 'PNG' },
  { title: 'JPEG', value: 'jpeg', icon: 'mdi-file-jpg-box', shortLabel: 'JPG' },
  { title: 'WebP', value: 'webp', icon: 'mdi-file-image-outline', shortLabel: 'WebP' },
];

const recipePreview = computed(() => (recipe.value ? JSON.stringify(recipe.value, null, 2) : ''));
const downloadLabel = computed(() => `Download ${exportFormat.value.toUpperCase()}`);
</script>

<template>
  <section class="control-panel export-panel">
    <div class="panel-heading">
      <div>
        <p class="panel-label">Output</p>
        <h2>Export</h2>
      </div>
      <v-chip v-if="activeCrop" color="primary" variant="tonal">
        {{ activeCrop.width }} x {{ activeCrop.height }}
      </v-chip>
    </div>

    <v-btn-toggle v-model="exportFormat" class="format-toggle" color="primary" divided mandatory>
      <v-tooltip v-for="item in exportFormats" :key="item.value" :text="item.title">
        <template #activator="{ props }">
          <v-btn v-bind="props" :value="item.value">
            <v-icon :icon="item.icon" />
            <span class="tab-short">{{ item.shortLabel }}</span>
            <span class="tab-label">{{ item.title }}</span>
          </v-btn>
        </template>
      </v-tooltip>
    </v-btn-toggle>

    <div class="export-actions">
      <v-btn
        block
        color="primary"
        prepend-icon="mdi-download"
        :loading="isExporting"
        @click="editor.exportImage"
      >
        {{ downloadLabel }}
      </v-btn>
      <v-btn block variant="tonal" prepend-icon="mdi-code-json" @click="editor.exportRecipe">
        Download JSON
      </v-btn>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" density="compact">
      {{ error }}
    </v-alert>

    <v-expansion-panels variant="accordion">
      <v-expansion-panel title="Operations JSON">
        <v-expansion-panel-text>
          <pre class="recipe-preview">{{ recipePreview }}</pre>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </section>
</template>
