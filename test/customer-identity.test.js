'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  hasCustomerIdentity,
  ordersBelongToSameUser
} = require('../customer-identity');

test('reconoce al mismo cliente aunque cambien formato del teléfono o mayúsculas del correo', () => {
  assert.equal(ordersBelongToSameUser(
    { telefono_comprador: '+34 612-345-678', correo_comprador: 'CLIENTE@EXAMPLE.COM' },
    { telefono_comprador: '34612345678', correo_comprador: 'cliente@example.com' }
  ), true);
});

test('no confunde campos vacíos o marcadores N/A con identidad de cliente', () => {
  const pedidoSinIdentidad = {
    telefono_comprador: 'N/A',
    correo_comprador: 'n/a',
    usuarioId: 'undefined'
  };

  assert.equal(hasCustomerIdentity(pedidoSinIdentidad), false);
  assert.equal(ordersBelongToSameUser(pedidoSinIdentidad, pedidoSinIdentidad), false);
});

test('no marca como recurrente a alguien que no comparte identificadores reales', () => {
  assert.equal(ordersBelongToSameUser(
    { telefono_comprador: '+34 612 345 678', correo_comprador: 'uno@example.com' },
    { telefono_comprador: '+34 699 111 222', correo_comprador: 'dos@example.com' }
  ), false);
});
