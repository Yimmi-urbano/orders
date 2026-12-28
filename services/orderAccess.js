const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { customerFrom } = require('./customerAuth');

const CACHE_MS = 2 * 60 * 1000;
const DOMAINS_URL = 'https://api-domain.creceidea.pe/domains/my/domain';

const bearer = (req) => String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
const domainOf = (req) => String(req.headers.domain || '').trim().toLowerCase();
const deny = (res, status, message) => res.status(status).json({ status: false, message });

// Token de un solo pedido: deja al comprador sin cuenta ver y confirmar el pago del que acaba de hacer.
function signOrderToken(order) {
    const secret = process.env.CUSTOMER_JWT_SECRET;
    if (!secret) return undefined;
    return jwt.sign({ kind: 'order', domain: String(order.domain).toLowerCase(), order: order.orderNumber }, secret, { algorithm: 'HS256', expiresIn: '30d' });
}

function orderTokenFrom(req) {
    const secret = process.env.CUSTOMER_JWT_SECRET;
    const token = bearer(req);
    if (!secret || !token) return null;
    try {
        const data = jwt.verify(token, secret, { algorithms: ['HS256'] });
        return data.kind === 'order' && data.domain === domainOf(req) ? { orderNumber: data.order } : null;
    } catch {
        return null;
    }
}

// El dueño se comprueba con el token del panel contra la API de dominios.
function createOwnerCheck({ domainsUrl, fetcher = (...args) => fetch(...args), now = Date.now } = {}) {
    const cache = new Map();

    return async (req) => {
        const authorization = req.headers.authorization || '';
        if (!authorization.startsWith('Bearer ')) return 401;
        const key = crypto.createHash('sha256').update(authorization).digest('hex');
        try {
            let entry = cache.get(key);
            if (!entry || now() - entry.at > CACHE_MS) {
                const response = await fetcher(domainsUrl || process.env.AUTH_DOMAINS_URL || DOMAINS_URL, { headers: { Authorization: authorization }, signal: AbortSignal.timeout(10000) });
                if (!response.ok) return 401;
                const payload = await response.json();
                entry = { at: now(), domains: new Set((Array.isArray(payload) ? payload : []).map((item) => String(item.domain).toLowerCase())) };
                cache.set(key, entry);
            }
            return entry.domains.has(domainOf(req)) ? 200 : 403;
        } catch {
            return 502;
        }
    };
}

const MESSAGES = {
    401: 'Se necesita un token válido.',
    403: 'No tienes acceso a esta tienda.',
    502: 'No fue posible validar tu sesión.',
};

function createGuards(options) {
    const owner = createOwnerCheck(options);

    const requireOwner = async (req, res, next) => {
        const status = await owner(req);
        return status === 200 ? next() : deny(res, status, MESSAGES[status]);
    };

    // Un pedido lo puede tocar su comprador (con su token) o el dueño de la tienda.
    const requireOrderAccess = async (req, res, next) => {
        req.orderToken = orderTokenFrom(req);
        req.customer = customerFrom(req);
        if (req.orderToken || req.customer) return next();
        const status = await owner(req);
        if (status !== 200) return deny(res, status, MESSAGES[status]);
        req.isOwner = true;
        return next();
    };

    return { requireOwner, requireOrderAccess };
}

// Comprueba que el pedido sea el del token o el de la cuenta; el dueño ve todos.
function canSee(req, order) {
    if (req.isOwner) return true;
    if (req.orderToken) return req.orderToken.orderNumber === order.orderNumber;
    return Boolean(req.customer && order.customerId && req.customer.id === order.customerId);
}

module.exports = { signOrderToken, createGuards, canSee };
