<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';

import type { CropRect, ImageSource } from '@/types/editor';
import { clampCrop, fullImageCrop } from '@/utils/imagePipeline';

type CropHandle = 'n' | 'e' | 's' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
type DragMode = 'draw' | 'move' | 'resize';

interface ImagePoint {
  x: number;
  y: number;
}

interface DragState {
  mode: DragMode;
  startPoint: ImagePoint;
  startCrop: CropRect;
  handle?: CropHandle;
}

interface AspectPreset {
  label: string;
  value: string;
  ratio: number | null;
  icon: string;
  shortLabel: string;
}

const props = defineProps<{
  source: ImageSource;
  crop: CropRect;
  previewFilter: string;
  showOriginal: boolean;
}>();

const emit = defineEmits<{
  'update:crop': [crop: CropRect];
}>();

const aspectPresets = computed<AspectPreset[]>(() => [
  { label: 'Free', value: 'free', ratio: null, icon: 'mdi-aspect-ratio', shortLabel: 'Free' },
  {
    label: 'Original',
    value: 'original',
    ratio: props.source.width / props.source.height,
    icon: 'mdi-image-outline',
    shortLabel: 'Orig',
  },
  { label: '1:1', value: '1-1', ratio: 1, icon: 'mdi-crop-square', shortLabel: '1:1' },
  { label: '4:5', value: '4-5', ratio: 4 / 5, icon: 'mdi-crop-portrait', shortLabel: '4:5' },
  { label: '3:2', value: '3-2', ratio: 3 / 2, icon: 'mdi-crop-landscape', shortLabel: '3:2' },
  {
    label: '16:9',
    value: '16-9',
    ratio: 16 / 9,
    icon: 'mdi-monitor-screenshot',
    shortLabel: '16:9',
  },
]);

const imageRef = ref<HTMLImageElement | null>(null);
const dragState = ref<DragState | null>(null);
const activeAspect = ref<string>('free');

const selectedAspectRatio = computed(
  () => aspectPresets.value.find((preset) => preset.value === activeAspect.value)?.ratio ?? null,
);

const cropStyle = computed(() => ({
  left: `${(props.crop.x / props.source.width) * 100}%`,
  top: `${(props.crop.y / props.source.height) * 100}%`,
  width: `${(props.crop.width / props.source.width) * 100}%`,
  height: `${(props.crop.height / props.source.height) * 100}%`,
}));

function setFullCrop(): void {
  activeAspect.value = 'free';
  emit('update:crop', fullImageCrop(props.source));
}

function setCenterSquare(): void {
  applyAspectPreset('1-1');
}

function applyAspectPreset(value: string): void {
  activeAspect.value = value;
  const ratio = aspectPresets.value.find((preset) => preset.value === value)?.ratio ?? null;

  if (ratio === null) {
    return;
  }

  emit('update:crop', centeredCropForRatio(ratio));
}

function onPointerDown(event: PointerEvent): void {
  const point = pointerToImagePoint(event);

  if (!point) {
    return;
  }

  dragState.value = {
    mode: 'draw',
    startPoint: point,
    startCrop: { x: point.x, y: point.y, width: 1, height: 1 },
  };
  emit('update:crop', dragSelectionCrop(point, point));
  bindWindowPointerEvents();
}

function onCropMovePointerDown(event: PointerEvent): void {
  const point = pointerToImagePoint(event);

  if (!point) {
    return;
  }

  dragState.value = {
    mode: 'move',
    startPoint: point,
    startCrop: props.crop,
  };
  bindWindowPointerEvents();
}

function onHandlePointerDown(event: PointerEvent, handle: CropHandle): void {
  const point = pointerToImagePoint(event);

  if (!point) {
    return;
  }

  dragState.value = {
    mode: 'resize',
    startPoint: point,
    startCrop: props.crop,
    handle,
  };
  bindWindowPointerEvents();
}

function onPointerMove(event: PointerEvent): void {
  if (!dragState.value) {
    return;
  }

  const point = pointerToImagePoint(event);

  if (!point) {
    return;
  }

  if (dragState.value.mode === 'draw') {
    emit('update:crop', dragSelectionCrop(dragState.value.startPoint, point));
    return;
  }

  if (dragState.value.mode === 'move') {
    emit('update:crop', movedCrop(dragState.value.startCrop, dragState.value.startPoint, point));
    return;
  }

  if (dragState.value.handle) {
    emit(
      'update:crop',
      resizedCrop(
        dragState.value.startCrop,
        dragState.value.startPoint,
        point,
        dragState.value.handle,
      ),
    );
  }
}

function onPointerUp(): void {
  dragState.value = null;
  unbindWindowPointerEvents();
}

// Converts a fresh pointer drag into source-pixel crop coordinates. When an aspect preset is active, the dragged rectangle is constrained before being clamped to the image bounds.
function dragSelectionCrop(start: ImagePoint, current: ImagePoint): CropRect {
  const ratio = selectedAspectRatio.value;

  if (ratio === null) {
    return clampCrop(
      {
        x: Math.min(start.x, current.x),
        y: Math.min(start.y, current.y),
        width: Math.max(8, Math.abs(current.x - start.x)),
        height: Math.max(8, Math.abs(current.y - start.y)),
      },
      props.source,
    );
  }

  return cropFromAnchorAndPoint(start, current, ratio);
}

// Moves the current crop by pointer delta while keeping its size and staying inside the source image.
function movedCrop(startCrop: CropRect, startPoint: ImagePoint, current: ImagePoint): CropRect {
  return clampCrop(
    {
      ...startCrop,
      x: startCrop.x + current.x - startPoint.x,
      y: startCrop.y + current.y - startPoint.y,
    },
    props.source,
  );
}

// Resizes from the active edge/corner handle. Free mode changes only dragged sides; aspect presets delegate to ratio-aware helpers.
function resizedCrop(
  startCrop: CropRect,
  startPoint: ImagePoint,
  current: ImagePoint,
  handle: CropHandle,
): CropRect {
  const ratio = selectedAspectRatio.value;

  if (ratio !== null) {
    return resizedCropWithAspect(startCrop, current, handle, ratio);
  }

  const left = handle.includes('w') ? startCrop.x + current.x - startPoint.x : startCrop.x;
  const right = handle.includes('e')
    ? startCrop.x + startCrop.width + current.x - startPoint.x
    : startCrop.x + startCrop.width;
  const top = handle.includes('n') ? startCrop.y + current.y - startPoint.y : startCrop.y;
  const bottom = handle.includes('s')
    ? startCrop.y + startCrop.height + current.y - startPoint.y
    : startCrop.y + startCrop.height;

  return clampCrop(
    {
      x: Math.min(left, right),
      y: Math.min(top, bottom),
      width: Math.max(8, Math.abs(right - left)),
      height: Math.max(8, Math.abs(bottom - top)),
    },
    props.source,
  );
}

// Keeps a fixed ratio by treating the opposite corner as the anchor for corner handles, or resizing around center for side handles.
function resizedCropWithAspect(
  startCrop: CropRect,
  current: ImagePoint,
  handle: CropHandle,
  ratio: number,
): CropRect {
  const anchor = oppositeAnchor(startCrop, handle);

  if (handle.length === 1) {
    const next = resizedSideWithAspect(startCrop, current, handle, ratio);
    return clampCrop(next, props.source);
  }

  return cropFromAnchorAndPoint(anchor, current, ratio);
}

function resizedSideWithAspect(
  startCrop: CropRect,
  current: ImagePoint,
  handle: CropHandle,
  ratio: number,
): CropRect {
  if (handle === 'e' || handle === 'w') {
    const anchorX = handle === 'e' ? startCrop.x : startCrop.x + startCrop.width;
    const width = Math.max(8, Math.abs(current.x - anchorX));
    const height = width / ratio;

    return {
      x: handle === 'e' ? startCrop.x : anchorX - width,
      y: startCrop.y + (startCrop.height - height) / 2,
      width,
      height,
    };
  }

  const anchorY = handle === 's' ? startCrop.y : startCrop.y + startCrop.height;
  const height = Math.max(8, Math.abs(current.y - anchorY));
  const width = height * ratio;

  return {
    x: startCrop.x + (startCrop.width - width) / 2,
    y: handle === 's' ? startCrop.y : anchorY - height,
    width,
    height,
  };
}

// Builds the largest ratio-locked rectangle that fits between an anchor point and the current pointer direction.
function cropFromAnchorAndPoint(anchor: ImagePoint, point: ImagePoint, ratio: number): CropRect {
  const directionX = point.x >= anchor.x ? 1 : -1;
  const directionY = point.y >= anchor.y ? 1 : -1;
  let width = Math.max(8, Math.abs(point.x - anchor.x));
  let height = width / ratio;

  if (height > Math.abs(point.y - anchor.y) && Math.abs(point.y - anchor.y) > 8) {
    height = Math.abs(point.y - anchor.y);
    width = height * ratio;
  }

  return clampCrop(
    {
      x: directionX > 0 ? anchor.x : anchor.x - width,
      y: directionY > 0 ? anchor.y : anchor.y - height,
      width,
      height,
    },
    props.source,
  );
}

function oppositeAnchor(crop: CropRect, handle: CropHandle): ImagePoint {
  return {
    x: handle.includes('w') ? crop.x + crop.width : crop.x,
    y: handle.includes('n') ? crop.y + crop.height : crop.y,
  };
}

function centeredCropForRatio(ratio: number): CropRect {
  const sourceRatio = props.source.width / props.source.height;
  const width = sourceRatio > ratio ? props.source.height * ratio : props.source.width;
  const height = sourceRatio > ratio ? props.source.height : props.source.width / ratio;

  return clampCrop(
    {
      x: (props.source.width - width) / 2,
      y: (props.source.height - height) / 2,
      width,
      height,
    },
    props.source,
  );
}

// Pointer events arrive in rendered CSS pixels; this maps them back to original image pixels so all operations remain replayable.
function pointerToImagePoint(event: PointerEvent): ImagePoint | null {
  const image = imageRef.value;

  if (!image) {
    return null;
  }

  const rect = image.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * props.source.width;
  const y = ((event.clientY - rect.top) / rect.height) * props.source.height;

  return {
    x: Math.max(0, Math.min(Math.round(x), props.source.width)),
    y: Math.max(0, Math.min(Math.round(y), props.source.height)),
  };
}

function bindWindowPointerEvents(): void {
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp, { once: true });
}

function unbindWindowPointerEvents(): void {
  window.removeEventListener('pointermove', onPointerMove);
}

onBeforeUnmount(() => {
  unbindWindowPointerEvents();
});
</script>

<template>
  <section class="workspace">
    <div class="workspace-toolbar">
      <div>
        <p class="panel-label">{{ source.fileName }}</p>
        <h2>{{ source.width }} x {{ source.height }} px</h2>
      </div>

      <div class="toolbar-actions">
        <v-btn-toggle
          v-model="activeAspect"
          class="aspect-toggle"
          color="primary"
          density="comfortable"
          divided
          mandatory
          variant="outlined"
          @update:model-value="applyAspectPreset(String($event))"
        >
          <v-tooltip v-for="preset in aspectPresets" :key="preset.value" :text="preset.label">
            <template #activator="{ props: tooltipProps }">
              <v-btn v-bind="tooltipProps" :value="preset.value">
                <v-icon :icon="preset.icon" />
                <span class="tab-short">{{ preset.shortLabel }}</span>
                <span class="tab-label">{{ preset.label }}</span>
              </v-btn>
            </template>
          </v-tooltip>
        </v-btn-toggle>

        <v-tooltip text="Use full image">
          <template #activator="{ props: tooltipProps }">
            <v-btn
              v-bind="tooltipProps"
              icon="mdi-fit-to-page-outline"
              variant="tonal"
              @click="setFullCrop"
            />
          </template>
        </v-tooltip>

        <v-tooltip text="Centered square crop">
          <template #activator="{ props: tooltipProps }">
            <v-btn
              v-bind="tooltipProps"
              icon="mdi-crop-square"
              variant="tonal"
              @click="setCenterSquare"
            />
          </template>
        </v-tooltip>
      </div>
    </div>

    <div class="image-stage">
      <div class="image-frame" @pointerdown="onPointerDown">
        <img
          ref="imageRef"
          class="editable-image"
          :src="source.dataUrl"
          :style="{ filter: previewFilter }"
          alt="Editable upload"
          draggable="false"
        />
        <div class="crop-box" :style="cropStyle" @pointerdown.stop="onCropMovePointerDown">
          <span class="crop-box__label">{{ crop.width }} x {{ crop.height }}</span>
          <span class="crop-grid crop-grid--v crop-grid--v-one" />
          <span class="crop-grid crop-grid--v crop-grid--v-two" />
          <span class="crop-grid crop-grid--h crop-grid--h-one" />
          <span class="crop-grid crop-grid--h crop-grid--h-two" />
          <button
            v-for="handle in ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']"
            :key="handle"
            class="crop-handle"
            :class="`crop-handle--${handle}`"
            type="button"
            :aria-label="`Resize crop ${handle}`"
            @pointerdown.stop="onHandlePointerDown($event, handle as CropHandle)"
          />
        </div>
      </div>
    </div>
  </section>
</template>
