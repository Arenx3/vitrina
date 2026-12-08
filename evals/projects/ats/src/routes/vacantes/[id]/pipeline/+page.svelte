<script>
  import t from '$lib/i18n/es.json';
  let { data } = $props();
  const etapas = t['pipeline.etapas'].split(', ');
</script>

<header class="mb-4">
  <h1 class="text-2xl font-bold">{data.vacante.titulo}</h1>
  <p class="text-gray-500">{data.vacante.ubicacion} · {data.vacante.candidatos} candidatos</p>
</header>
<div class="flex gap-2 mb-4">
  <input placeholder={t['pipeline.buscar']} class="border rounded px-3 py-1.5 w-64" />
  <select class="border rounded px-2"><option>Todas las fuentes</option><option>Referido</option><option>LinkedIn</option><option>Bolsa de trabajo</option></select>
</div>
<div class="grid grid-cols-5 gap-3">
  {#each etapas as etapa}
    <section class="bg-gray-100 rounded-lg p-2">
      <h2 class="font-semibold text-sm mb-2">{etapa}</h2>
      {#each data.candidatos.filter((c) => c.etapa === etapa) as c}
        <a href="/candidatos/{c.id}" class="block bg-white rounded shadow p-2 mb-2">
          <p class="font-medium">{c.nombre}</p>
          <p class="text-xs text-gray-500">{c.fuente} · {'★'.repeat(c.calificacion)}</p>
        </a>
      {/each}
    </section>
  {/each}
</div>
