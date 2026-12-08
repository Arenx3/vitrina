<script>
  import '../app.css';
  import t from '$lib/i18n/es.json';
  let { children } = $props();
</script>

<div class="flex min-h-screen bg-gray-50">
  <nav class="w-60 bg-white border-r p-4 space-y-1">
    <p class="font-bold text-marca mb-6">Reclutia</p>
    <a href="/vacantes" class="block px-2 py-1.5 rounded hover:bg-gray-100">{t['nav.vacantes']}</a>
    <a href="/candidatos" class="block px-2 py-1.5 rounded hover:bg-gray-100">{t['nav.candidatos']}</a>
    <a href="/entrevistas" class="block px-2 py-1.5 rounded hover:bg-gray-100">{t['nav.entrevistas']}</a>
  </nav>
  <main class="flex-1 p-6">{@render children()}</main>
</div>
