<script setup lang="ts">
const cesta = useCestaStore();
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
</script>

<template>
  <main>
    <h1>Tu cesta</h1>
    <p v-if="!cesta.lineas.length">Tu cesta está vacía. Echa un vistazo a los cafés de temporada.</p>
    <ul v-else>
      <li v-for="l in cesta.lineas" :key="l.id" class="tarjeta">
        <strong>{{ l.nombre }}</strong> · {{ l.peso }} g · {{ l.molienda }}
        <input type="number" min="1" :value="l.cantidad" aria-label="Cantidad" />
        <span>{{ euros.format(l.precio * l.cantidad) }}</span>
        <button>Quitar</button>
      </li>
    </ul>
    <aside class="tarjeta">
      <p>Subtotal <span>{{ euros.format(cesta.subtotal) }}</span></p>
      <p>Envío <span>{{ cesta.subtotal >= 35 ? 'Gratis' : euros.format(4.9) }}</span></p>
      <p>Total <strong>{{ euros.format(cesta.total) }}</strong></p>
      <button class="boton">Finalizar compra</button>
    </aside>
  </main>
</template>
