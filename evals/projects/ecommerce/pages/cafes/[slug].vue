<script setup lang="ts">
import cafes from '~/data/productos.json';
const route = useRoute();
const cafe = cafes.find((c) => c.slug === route.params.slug)!;
const molienda = ref('grano');
const peso = ref(250);
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
</script>

<template>
  <main class="ficha">
    <img :src="cafe.imagen" :alt="`Bolsa de café ${cafe.nombre}`" width="560" height="560" />
    <section>
      <p>{{ cafe.origen }} · {{ cafe.productor }}</p>
      <h1>{{ cafe.nombre }}</h1>
      <p>{{ cafe.descripcion }}</p>
      <dl>
        <dt>Variedad</dt><dd>{{ cafe.variedad }}</dd>
        <dt>Proceso</dt><dd>{{ cafe.proceso }}</dd>
        <dt>Altitud</dt><dd>{{ cafe.altitud }} m</dd>
        <dt>Notas de cata</dt><dd>{{ cafe.notas.join(', ') }}</dd>
      </dl>
      <label>Peso <select v-model="peso"><option :value="250">250 g</option><option :value="1000">1 kg</option></select></label>
      <label>Molienda <select v-model="molienda"><option value="grano">En grano</option><option value="filtro">Filtro (V60, Chemex)</option><option value="espresso">Espresso</option><option value="italiana">Cafetera italiana</option></select></label>
      <p class="precio">{{ euros.format(peso === 250 ? cafe.precio250 : cafe.precio1000) }}</p>
      <button class="boton">Añadir a la cesta</button>
      <p>Suscríbete y ahorra un 10 %: te lo enviamos cada 2 o 4 semanas.</p>
    </section>
  </main>
</template>
