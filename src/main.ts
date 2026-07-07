import '@mdi/font/css/materialdesignicons.css';
import 'vuetify/styles';
import './styles/main.scss';

import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';

import App from './App.vue';

const vuetify = createVuetify({
  components,
  directives,
  theme: {
    defaultTheme: 'editorTheme',
    themes: {
      editorTheme: {
        dark: false,
        colors: {
          primary: '#176b87',
          secondary: '#7d5a50',
          accent: '#d68060',
          surface: '#ffffff',
          background: '#f7f8f5',
        },
      },
    },
  },
});

createApp(App).use(createPinia()).use(vuetify).mount('#app');
