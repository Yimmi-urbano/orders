const test = require('node:test');
const assert = require('node:assert');
const { signOrderToken, createGuards, canSee } = require('../services/orderAccess');

process.env.CUSTOMER_JWT_SECRET = 'secreto-de-prueba';
const domains = async (url, { headers }) => ({ ok: headers.Authorization === 'Bearer dueno', json: async () => [{ domain: 'mitienda.pe' }] });

const run = async (guard, authorization, domain = 'mitienda.pe') => {
    const req = { headers: { domain, ...(authorization ? { authorization } : {}) } };
    const out = { status: 200, req };
    const res = { status: (code) => { out.status = code; return res; }, json: () => res };
    await guard(req, res, () => {});
    return out;
};

test('las rutas del dueño rechazan sin token, con token ajeno y en otra tienda', async () => {
    const { requireOwner } = createGuards({ fetcher: domains });
    assert.strictEqual((await run(requireOwner)).status, 401);
    assert.strictEqual((await run(requireOwner, 'Bearer otro')).status, 401);
    assert.strictEqual((await run(requireOwner, 'Bearer dueno', 'otra.pe')).status, 403);
    assert.strictEqual((await run(requireOwner, 'Bearer dueno')).status, 200);
});

test('el token de un pedido solo abre ese pedido y en su tienda', async () => {
    const { requireOrderAccess } = createGuards({ fetcher: domains });
    const token = `Bearer ${signOrderToken({ domain: 'mitienda.pe', orderNumber: 'A1' })}`;
    const { req, status } = await run(requireOrderAccess, token);
    assert.strictEqual(status, 200);
    assert.strictEqual(canSee(req, { orderNumber: 'A1' }), true);
    assert.strictEqual(canSee(req, { orderNumber: 'A2' }), false);
    assert.strictEqual((await run(requireOrderAccess, token, 'otra.pe')).status, 401);
    assert.strictEqual((await run(requireOrderAccess)).status, 401);
});
