<script>
  let { data } = $props();
  const c = data.candidato;
</script>

<header class="flex items-start justify-between mb-6">
  <div>
    <h1 class="text-2xl font-bold">{c.nombre}</h1>
    <p class="text-gray-500">{c.puestoActual} · {c.etapa}</p>
  </div>
  <div class="flex gap-2">
    <button class="border px-3 py-1.5 rounded">Rechazar</button>
    <button class="bg-marca text-white px-3 py-1.5 rounded">Mover a siguiente etapa</button>
  </div>
</header>
<div class="grid grid-cols-3 gap-6">
  <section class="col-span-2 bg-white rounded-lg shadow p-4">
    <h2 class="font-semibold mb-2">Experiencia</h2>
    {#each c.experiencia as e}
      <div class="mb-3"><p class="font-medium">{e.puesto} · {e.empresa}</p><p class="text-sm text-gray-500">{e.periodo}</p><p class="text-sm">{e.resumen}</p></div>
    {/each}
  </section>
  <aside class="space-y-4">
    <section class="bg-white rounded-lg shadow p-4">
      <h2 class="font-semibold mb-2">Evaluaciones</h2>
      {#each c.evaluaciones as ev}<p class="text-sm">{ev.entrevistador}: {ev.puntaje}/5 en {ev.area}</p>{/each}
    </section>
    <section class="bg-white rounded-lg shadow p-4">
      <h2 class="font-semibold mb-2">Notas del equipo</h2>
      {#each c.notas as n}<p class="text-sm mb-2"><strong>{n.autor}</strong> · {n.fecha}<br />{n.texto}</p>{/each}
    </section>
  </aside>
</div>
