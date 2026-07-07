import eslintConfigPrettier from 'eslint-config-prettier';
import pluginVue from 'eslint-plugin-vue';
import vueTs from '@vue/eslint-config-typescript';

export default [
  {
    ignores: ['dist', 'coverage', 'node_modules'],
  },
  ...pluginVue.configs['flat/recommended'],
  ...vueTs(),
  eslintConfigPrettier,
  {
    files: ['**/*.{ts,vue}'],
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'off',
    },
  },
];
