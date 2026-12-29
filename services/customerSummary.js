// Agrupa los pedidos de una tienda por comprador: por correo y, si falta, por teléfono.
const text = (value) => String(value ?? '').trim();

function summarizeCustomers(orders) {
    const customers = new Map();
    for (const order of orders) {
        const info = order.clientInfo || {};
        const email = text(info.email).toLowerCase();
        const phone = text(info.phone);
        const key = email || phone;
        if (!key) continue;

        let customer = customers.get(key);
        if (!customer) {
            customer = { email, name: '', phone: '', document: '', orders: 0, paidOrders: 0, spent: {}, lastOrderAt: null };
            customers.set(key, customer);
        }
        // Los pedidos llegan del más reciente al más antiguo: manda el primer dato que exista.
        customer.name ||= [text(info.first_name), text(info.last_name)].filter(Boolean).join(' ');
        customer.phone ||= phone;
        customer.document ||= text(info.number_doc);
        customer.lastOrderAt ||= order.createdAt || null;
        customer.orders += 1;
        if (order.paymentStatus?.typeStatus === 'completed') {
            const currency = order.currency || 'PEN';
            customer.paidOrders += 1;
            customer.spent[currency] = Math.round(((customer.spent[currency] || 0) + (Number(order.total) || 0)) * 100) / 100;
        }
    }
    return [...customers.values()];
}

module.exports = { summarizeCustomers };
