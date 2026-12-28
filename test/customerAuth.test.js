const test = require('node:test');
const assert = require('node:assert');
const jwt = require('jsonwebtoken');
const { customerFrom } = require('../services/customerAuth');

process.env.CUSTOMER_JWT_SECRET = 'secreto-de-prueba';
const token = (extra = {}, secret = 'secreto-de-prueba') => jwt.sign({ sub: 'abc', domain: 'mitienda.pe', kind: 'customer', ...extra }, secret);
const request = (value, domain = 'mitienda.pe') => ({ headers: { domain, authorization: `Bearer ${value}` } });

test('reconoce al comprador de la misma tienda', () => {
    assert.deepStrictEqual(customerFrom(request(token())), { id: 'abc' });
});

test('rechaza otra tienda, otra firma, otro tipo y sin token', () => {
    assert.strictEqual(customerFrom(request(token(), 'otra.pe')), null);
    assert.strictEqual(customerFrom(request(token({}, 'otro'))), null);
    assert.strictEqual(customerFrom(request(token({ kind: 'admin' }))), null);
    assert.strictEqual(customerFrom({ headers: { domain: 'mitienda.pe' } }), null);
});
