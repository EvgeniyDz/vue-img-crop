import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';

import AdjustmentPanel from '@/components/AdjustmentPanel.vue';
import ExportPanel from '@/components/ExportPanel.vue';
import UploadPanel from '@/components/UploadPanel.vue';
import { useEditorStore } from '@/stores/editor';
import type { ImageSource } from '@/types/editor';

const source: ImageSource = {
  dataUrl: 'data:image/png;base64,abc',
  fileName: 'poster.png',
  width: 1200,
  height: 800,
  mimeType: 'image/png',
};

const vuetifyStubs = {
  'v-alert': { template: '<section><slot /></section>' },
  'v-btn': {
    props: ['icon', 'prependIcon', 'value'],
    emits: ['click'],
    template:
      '<button type="button" @click="$emit(\'click\', $event)"><slot />{{ value || icon || prependIcon }}</button>',
  },
  'v-btn-toggle': { template: '<div><slot /></div>' },
  'v-chip': { template: '<span><slot /></span>' },
  'v-expansion-panel': {
    props: ['title'],
    template: '<section><button>{{ title }}</button><slot /></section>',
  },
  'v-expansion-panel-text': { template: '<div><slot /></div>' },
  'v-expansion-panels': { template: '<div><slot /></div>' },
  'v-icon': { props: ['icon'], template: '<i>{{ icon }}</i>' },
  'v-slider': { props: ['label'], template: '<label>{{ label }}<input type="range" /></label>' },
  'v-switch': {
    props: ['label', 'modelValue'],
    emits: ['update:modelValue'],
    template:
      '<label><input type="checkbox" @change="$emit(\'update:modelValue\', true)" />{{ label }}</label>',
  },
  'v-tooltip': { template: '<span><slot name="activator" :props="{}" /></span>' },
};

function mountWithPlugins(component: object) {
  return mount(component, {
    global: {
      plugins: [createPinia()],
      stubs: vuetifyStubs,
    },
  });
}

function mountWithLoadedImage(component: object) {
  const pinia = createPinia();
  const wrapper = mount(component, {
    global: {
      plugins: [pinia],
      stubs: vuetifyStubs,
    },
  });
  const editor = useEditorStore();
  editor.source = source;
  editor.crop = { x: 0, y: 0, width: source.width, height: source.height };

  return { wrapper, editor };
}

describe('editor UI', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  it('renders the upload screen content', () => {
    const wrapper = mountWithPlugins(UploadPanel);

    expect(wrapper.text()).toContain('Prepare an image for output');
    expect(wrapper.text()).toContain('Drop image here');
    expect(wrapper.text()).toContain('Choose image');
    expect(wrapper.text()).toContain('Original stays untouched');
    expect(wrapper.text()).toContain('Operations are explicit');
  });

  it('opens the native file picker from the upload button', async () => {
    const wrapper = mountWithPlugins(UploadPanel);
    const input = wrapper.find('input[type="file"]');
    const click = vi.spyOn(input.element as HTMLInputElement, 'click').mockImplementation(() => {});

    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('Choose image'))
      ?.trigger('click');

    expect(click).toHaveBeenCalledOnce();
  });

  it('highlights the drop zone while dragging over it', async () => {
    const wrapper = mountWithPlugins(UploadPanel);

    await wrapper.get('.upload-panel').trigger('dragover');
    expect(wrapper.classes()).toContain('upload-panel--active');

    await wrapper.get('.upload-panel').trigger('dragleave');
    expect(wrapper.classes()).not.toContain('upload-panel--active');
  });

  it('renders adjustment controls and reset button works', async () => {
    const { wrapper, editor } = mountWithLoadedImage(AdjustmentPanel);

    expect(wrapper.text()).toContain('Color controls');
    expect(wrapper.text()).toContain('Brightness');
    expect(wrapper.text()).toContain('Contrast');
    expect(wrapper.text()).toContain('Saturation');
    expect(wrapper.text()).toContain('Reset color');

    editor.adjustments.brightness = 140;
    editor.filter = 'sepia';
    await nextTick();

    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('Reset color'))
      ?.trigger('click');

    expect(editor.adjustments).toEqual({ brightness: 100, contrast: 100, saturation: 100 });
    expect(editor.filter).toBe('none');
  });

  it('renders export controls and the JSON button is clickable', async () => {
    const { wrapper, editor } = mountWithLoadedImage(ExportPanel);
    const exportRecipe = vi.spyOn(editor, 'exportRecipe').mockImplementation(() => {});
    await nextTick();

    expect(wrapper.text()).toContain('Export');
    expect(wrapper.text()).toContain('1200 x 800');
    expect(wrapper.text()).toContain('Download PNG');
    expect(wrapper.text()).toContain('Download JSON');
    expect(wrapper.text()).toContain('Operations JSON');

    await wrapper
      .findAll('button')
      .find((button) => button.text().includes('Download JSON'))
      ?.trigger('click');

    expect(exportRecipe).toHaveBeenCalledOnce();
  });
});
