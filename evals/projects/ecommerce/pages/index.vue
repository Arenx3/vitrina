<script setup lang="ts">
import cafes from '~/data/productos.json';
const filtro = ref('todos');
const visibles = computed(() => (filtro.value === 'todos' ? cafes : cafes.filter((c) => c.metodo.includes(filtro.value))));
</script>

<template>
  <main>
    <header>
      <h1>Cafés de temporada</h1>
      <p>Tostamos cada martes y jueves en nuestro obrador de Russafa. Envío gratis desde 35 €.</p>
    </header>
    <nav aria-label="Filtrar por método">
      <button @click="filtro = 'todos'">Todos</button>
      <button @click="filtro = 'filtro'">Para filtro</button>
      <button @click="filtro = 'espresso'">Para espresso</button>
    </nav>
    <section class="rejilla">
      <TarjetaCafe v-for="c in visibles" :key="c.slug" :cafe="c" />
    </section>
  </main>
</template>
