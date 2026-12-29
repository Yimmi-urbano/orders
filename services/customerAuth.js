const jwt = require('jsonwebtoken');

// Identifica al comprador con sesión iniciada. El token lo firma la API de clientes con el mismo secreto.
function customerFrom(req) {
    const secret = process.env.CUSTOMER_JWT_SECRET;
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!secret || !token) return null;
    try {
        const data = jwt.verify(token, secret, { algorithms: ['HS256'] });
        const domain = String(req.headers.domain || '').trim().toLowerCase();
        if (data.kind !== 'customer' || data.domain !== domain) return null;
        return data.verifiedEmail ? { id: data.sub, email: data.verifiedEmail } : { id: data.sub };
    } catch {
        return null;
    }
}

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Sus compras: las hechas con sesión y, con el correo comprobado, también las de invitado.
function ownOrders(customer, domain) {
    if (!customer.email) return { domain, customerId: customer.id };
    const email = new RegExp(`^${escapeRegex(customer.email)}$`, 'i');
    return { domain, $or: [{ customerId: customer.id }, { 'clientInfo.email': email }] };
}

function owns(customer, order) {
    if (order.customerId && order.customerId === customer.id) return true;
    return Boolean(customer.email && String(order.clientInfo?.email || '').trim().toLowerCase() === customer.email);
}

module.exports = { customerFrom, ownOrders, owns };
