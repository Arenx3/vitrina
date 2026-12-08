<script>
  import t from '$lib/i18n/es.json';
  let { data } = $props();
</script>

<div class="flex items-center justify-between mb-4">
  <h1 class="text-2xl font-bold">{t['vacantes.titulo']}</h1>
  <a href="/vacantes/nueva" class="bg-marca text-white px-4 py-2 rounded-lg">{t['vacantes.nueva']}</a>
</div>
<table class="w-full bg-white rounded-lg shadow text-sm">
  <thead class="bg-gray-100"><tr><th>Puesto</th><th>Equipo</th><th>Ubicación</th><th>Candidatos</th><th>Días abierta</th><th>Estado</th></tr></thead>
  <tbody>
    {#each data.vacantes as v}
      <tr class="border-t"><td><a href="/vacantes/{v.id}/pipeline">{v.titulo}</a></td><td>{v.equipo}</td><td>{v.ubicacion}</td><td>{v.candidatos}</td><td>{v.diasAbierta}</td><td>{v.estado}</td></tr>
    {/each}
  </tbody>
</table>
