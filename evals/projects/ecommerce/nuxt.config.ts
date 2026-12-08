export default defineNuxtConfig({
  css: ['~/assets/css/main.css'],
  modules: ['@pinia/nuxt'],
  app: { head: { htmlAttrs: { lang: 'es' }, title: 'Tostadero Brasa' } },
});
