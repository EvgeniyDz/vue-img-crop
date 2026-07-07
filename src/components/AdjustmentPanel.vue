<script setup lang="ts">
import { storeToRefs } from 'pinia';

import type { FilterName } from '@/types/editor';
import { useEditorStore } from '@/stores/editor';

const editor = useEditorStore();
const { adjustments, filter, showOriginal } = storeToRefs(editor);

const filters: Array<{ title: string; value: FilterName; icon: string }> = [
  { title: 'None', value: 'none', icon: 'mdi-image-outline' },
  { title: 'Greyscale', value: 'grayscale', icon: 'mdi-circle-opacity' },
  { title: 'Sepia', value: 'sepia', icon: 'mdi-weather-sunny' },
  { title: 'Invert', value: 'invert', icon: 'mdi-invert-colors' },
];
</script>

<template>
  <section class="control-panel">
    <div class="panel-heading">
      <div>
        <p class="panel-label">Live adjustments</p>
        <h2>Color controls</h2>
      </div>
      <v-switch
        v-model="showOriginal"
        color="primary"
        density="compact"
        hide-details
        inset
        label="Original"
      />
    </div>

    <div class="slider-stack">
      <v-slider
        v-model="adjustments.brightness"
        color="primary"
        label="Brightness"
        min="0"
        max="200"
        step="1"
        thumb-label
      />
      <v-slider
        v-model="adjustments.contrast"
        color="primary"
        label="Contrast"
        min="0"
        max="200"
        step="1"
        thumb-label
      />
      <v-slider
        v-model="adjustments.saturation"
        color="primary"
        label="Saturation"
        min="0"
        max="200"
        step="1"
        thumb-label
      />
    </div>

    <v-btn-toggle v-model="filter" class="filter-toggle" color="primary" divided mandatory>
      <v-tooltip v-for="item in filters" :key="item.value" :text="item.title">
        <template #activator="{ props }">
          <v-btn v-bind="props" :value="item.value" :icon="item.icon" />
        </template>
      </v-tooltip>
    </v-btn-toggle>

    <v-btn block prepend-icon="mdi-restore" variant="tonal" @click="editor.resetAdjustments">
      Reset color
    </v-btn>
  </section>
</template>
