'use strict';

const PLACEHOLDER_VALUES = new Set([
  '',
  'n/a',
  'na',
  'none',
  'null',
  'undefined',
  'desconocido'
]);

function normalizeCustomerPhone(value) {
  const phone = String(value || '').replace(/\D/g, '');
  return phone.length >= 6 && phone.length <= 15 ? phone : '';
}

function normalizeCustomerEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  return PLACEHOLDER_VALUES.has(email) || !email.includes('@') ? '' : email;
}

function customerIdentityKeys(customer) {
  if (!customer || typeof customer !== 'object') return [];

  const keys = [];
  const phone = normalizeCustomerPhone(customer.telefono_comprador);
  const email = normalizeCustomerEmail(customer.correo_comprador);
  const userId = customer.usuarioId || customer.userId || customer.id_usuario;

  if (phone) keys.push(`phone:${phone}`);
  if (email) keys.push(`email:${email}`);
  if (userId && !PLACEHOLDER_VALUES.has(String(userId).trim().toLowerCase())) {
    keys.push(`user:${String(userId).trim()}`);
  }

  return keys;
}

function hasCustomerIdentity(customer) {
  return customerIdentityKeys(customer).length > 0;
}

function ordersBelongToSameUser(first, second) {
  const firstKeys = new Set(customerIdentityKeys(first));
  return customerIdentityKeys(second).some(key => firstKeys.has(key));
}

module.exports = {
  hasCustomerIdentity,
  ordersBelongToSameUser
};
