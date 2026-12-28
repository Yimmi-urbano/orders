const mongoose = require('mongoose');
const ksuid = require('ksuid');

const orderSchema = new mongoose.Schema({
    orderNumber: { type: String, unique: true },
    domain: { type: String, required: true },
    // Cuenta del comprador que hizo el pedido con la sesión iniciada.
    customerId: { type: String },
    products: { type: [mongoose.Schema.Types.Mixed], default: [] },
    clientInfo: { type: mongoose.Schema.Types.Mixed, default: {} },
    billingInfo: { type: mongoose.Schema.Types.Mixed, default: {} },
    shippingInfo: { type: mongoose.Schema.Types.Mixed, default: {} },
    paymentStatus: {
        type: {
            typeStatus: { type: String, enum: ['pending', 'completed', 'failed', 'decline'], default: 'pending' },
            message: { type: String, default: '' },
            date: { type: Date },
            methodPayment: { type: String, enum: ['credit_card', 'yape', 'plin', 'transfer'], default: null }
        },
        default: {}
    },
    inventorySync: {
        status: { type: String, enum: ['not_requested', 'synced', 'failed'], default: 'not_requested' },
        movementIds: [{ type: String }],
        syncedAt: { type: Date },
        lastError: { type: String, default: '' }
    },
    total: { type: Number, required: true },
    currency: { type: String, required: true },
    orderStatus: {
        type: {
            typeStatus: { type: String, enum: ['pending', 'shipped', 'delivered', 'cancelled'], default: 'pending' },
            message: { type: String, default: '' },
            date: { type: Date }
        },
        default: {}
    }
}, { timestamps: true });

orderSchema.index({ domain: 1, customerId: 1, createdAt: -1 });

orderSchema.pre('save', async function (next) {
    if (!this.isNew) return next();

    try {
        const now = new Date();
        const ksuidString = await ksuid.random();
        const randomPart = ksuidString.string.slice(0, 7);

        this.orderNumber = `${Date.now()}${randomPart}`;
        this.createdAt = now;
        
    
        next();
    } catch (error) {
        next(error);
    }
});

module.exports = mongoose.model('Order', orderSchema);
