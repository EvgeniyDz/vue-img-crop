<script setup lang="ts">
import { storeToRefs } from 'pinia';

import AdjustmentPanel from '@/components/AdjustmentPanel.vue';
import CropWorkspace from '@/components/CropWorkspace.vue';
import ExportPanel from '@/components/ExportPanel.vue';
import UploadPanel from '@/components/UploadPanel.vue';
import { useEditorStore } from '@/stores/editor';

const editor = useEditorStore();
const { hasImage, source, activeCrop, previewFilter, showOriginal } = storeToRefs(editor);
</script>

<template>
  <v-app>
    <v-main>
      <div class="app-shell">
        <header class="topbar">
          <div>
            <p class="eyebrow">Print-ready image preparation</p>
            <h1>Image Editor</h1>
          </div>

          <v-btn
            v-if="hasImage"
            variant="tonal"
            color="primary"
            prepend-icon="mdi-image-plus"
            @click="editor.resetAllEdits"
          >
            Reset edits
          </v-btn>
        </header>

        <UploadPanel v-if="!hasImage" />

        <section v-else class="editor-grid">
          <CropWorkspace
            v-if="source && activeCrop"
            :source="source"
            :crop="activeCrop"
            :preview-filter="previewFilter"
            :show-original="showOriginal"
            @update:crop="editor.updateCrop"
          />

          <aside class="side-panel">
            <AdjustmentPanel />
            <ExportPanel />
          </aside>
        </section>
      </div>
    </v-main>
  </v-app>
</template>
