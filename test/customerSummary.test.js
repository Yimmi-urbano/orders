const test = require('node:test');
const assert = require('node:assert');
const { summarizeCustomers } = require('../services/customerSummary');

test('junta los pedidos de un comprador y solo suma lo pagado', () => {
    const order = (email, total, typeStatus, createdAt, extra = {}) => ({ clientInfo: { email, ...extra }, total, currency: 'PEN', paymentStatus: { typeStatus }, createdAt });
    const result = summarizeCustomers([
        order('Ana@x.com', 10, 'pending', '2026-03-02'),
        order('ana@x.com', 25.5, 'completed', '2026-03-01', { first_name: 'Ana', phone: '999' }),
        order('', 5, 'completed', '2026-02-01', { phone: '888' }),
        order('', 5, 'completed', '2026-01-01'),
    ]);
    assert.equal(result.length, 2);
    assert.deepEqual(result[0], { email: 'ana@x.com', name: 'Ana', phone: '999', document: '', orders: 2, paidOrders: 1, spent: { PEN: 25.5 }, lastOrderAt: '2026-03-02' });
});
