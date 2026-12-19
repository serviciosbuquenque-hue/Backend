const PEDIDOS_ASIGNADOS_RTDB_PATH = 'pedidos_asignados';

async function markPedidoEntregadoDesdeReaccion(secondaryRtdb, pedidoOrigenId, invalidatePedidosCaches) {
  if (!secondaryRtdb) throw new Error('La instancia secundaria de Firebase RTDB no está inicializada.');
  const pedidoId = String(pedidoOrigenId || '').trim();
  if (!pedidoId) return { updated: false, reason: 'pedido_no_asignado' };

  const snapshot = await secondaryRtdb.ref(PEDIDOS_ASIGNADOS_RTDB_PATH)
    .orderByChild('pedido_origen_id')
    .equalTo(pedidoId)
    .once('value');
  const assignedOrders = Object.entries(snapshot.val() || {});
  if (assignedOrders.length === 0) return { updated: false, reason: 'pedido_no_asignado' };

  const pendingOrders = assignedOrders.filter(([, order]) =>
    order && order.entregado !== true && String(order.entregado).toLowerCase() !== 'true'
  );
  if (pendingOrders.length === 0) return { updated: false, reason: 'ya_entregado' };

  await Promise.all(pendingOrders.map(([assignedId]) =>
    secondaryRtdb.ref(`${PEDIDOS_ASIGNADOS_RTDB_PATH}/${assignedId}`).update({ entregado: true })
  ));
  if (typeof invalidatePedidosCaches === 'function') invalidatePedidosCaches();

  return {
    updated: true,
    assignedId: pendingOrders[0][0],
    updatedCount: pendingOrders.length,
  };
}

module.exports = { markPedidoEntregadoDesdeReaccion };
