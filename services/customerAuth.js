const jwt = require('jsonwebtoken');

// Identifica al comprador con sesión iniciada. El token lo firma la API de clientes con el mismo secreto.
function customerFrom(req) {
    const secret = process.env.CUSTOMER_JWT_SECRET;
    const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!secret || !token) return null;
    try {
        const data = jwt.verify(token, secret, { algorithms: ['HS256'] });
        const domain = String(req.headers.domain || '').trim().toLowerCase();
        return data.kind === 'customer' && data.domain === domain ? { id: data.sub } : null;
    } catch {
        return null;
    }
}

module.exports = { customerFrom };
