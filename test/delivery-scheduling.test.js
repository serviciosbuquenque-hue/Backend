const test = require('node:test');
const assert = require('node:assert/strict');
const {
  getMinimumDeliveryDate,
  havanaDateTime,
  isValidDateKey,
  resolveDeliveryDate
} = require('../delivery-scheduling');

function havanaTime(time) {
  return new Date(`2026-11-28T${time}:00-05:00`);
}

test('calcula las reglas de cakes usando la fecha y hora de Cuba', () => {
  assert.deepEqual(havanaDateTime(havanaTime('18:01')), { date: '2026-11-28', minutes: 18 * 60 + 1 });
  assert.equal(getMinimumDeliveryDate([{ name: 'Cake de chocolate' }], havanaTime('18:00')), '2026-11-29');
  assert.equal(getMinimumDeliveryDate([{ name: 'Cake de chocolate' }], havanaTime('18:01')), '2026-11-30');
});

test('aplica los límites de carne y pedidos generales sin adelantar la fecha', () => {
  const cerdo = [{ name: 'Carne de cerdo por libra' }];
  const ovejo = [{ name: 'Carne de ovejo' }];
  assert.equal(getMinimumDeliveryDate(cerdo, havanaTime('14:00')), '2026-11-28');
  assert.equal(getMinimumDeliveryDate(cerdo, havanaTime('14:01')), '2026-11-29');
  assert.equal(getMinimumDeliveryDate(ovejo, havanaTime('15:00')), '2026-11-29');
  assert.equal(getMinimumDeliveryDate([{ name: 'Arroz' }], havanaTime('16:00')), '2026-11-28');
  assert.equal(getMinimumDeliveryDate([{ name: 'Arroz' }], havanaTime('16:01')), '2026-11-29');
});

test('el pernil asado requiere dos días de antelación a cualquier hora', () => {
  const pernil = [{ name: 'Pernil asado' }];
  assert.equal(getMinimumDeliveryDate(pernil, havanaTime('10:00')), '2026-11-30');
  assert.equal(getMinimumDeliveryDate(pernil, havanaTime('19:00')), '2026-11-30');
  assert.equal(resolveDeliveryDate('', pernil, havanaTime('10:00')), '2026-11-30');
  assert.equal(resolveDeliveryDate('2026-12-01', pernil, havanaTime('10:00')), '2026-12-01');
  assert.throws(
    () => resolveDeliveryDate('2026-11-29', pernil, havanaTime('10:00')),
    error => error.code === 'fecha_entrega_demasiado_cercana' && error.minimumDate === '2026-11-30'
  );
});

test('acepta una fecha posterior y rechaza fechas inválidas o anteriores al mínimo', () => {
  const pedido = [{ name: 'Torta de cumpleaños' }];
  assert.equal(resolveDeliveryDate('', pedido, havanaTime('17:00')), '2026-11-29');
  assert.equal(resolveDeliveryDate('2026-12-01', pedido, havanaTime('17:00')), '2026-12-01');
  assert.throws(
    () => resolveDeliveryDate('2026-11-28', pedido, havanaTime('17:00')),
    error => error.code === 'fecha_entrega_demasiado_cercana' && error.minimumDate === '2026-11-29'
  );
  assert.throws(
    () => resolveDeliveryDate('2026-02-30', [], havanaTime('10:00')),
    error => error.code === 'fecha_entrega_invalida'
  );
  assert.equal(isValidDateKey('2026-11-28'), true);
  assert.equal(isValidDateKey('2026-11-31'), false);
});
