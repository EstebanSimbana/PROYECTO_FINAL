import { storage } from './storage.js';

const DELIVERY_FEE = 3.50;

export class Cart {
  constructor(products = []) {
    this.products = products;
    this.items = storage.getCart();
    this.removeUnknownProducts();
  }

  removeUnknownProducts() {
    const validIds = new Set(this.products.map((product) => product.id));
    const normalized = this.items
      .filter((item) => validIds.has(Number(item.id)))
      .map((item) => ({ id: Number(item.id), quantity: Math.max(1, Number(item.quantity) || 1) }));

    if (JSON.stringify(normalized) !== JSON.stringify(this.items)) {
      this.items = normalized;
      this.persist();
    }
  }

  add(productId) {
    const id = Number(productId);
    const existing = this.items.find((item) => item.id === id);
    if (existing) existing.quantity += 1;
    else this.items.push({ id, quantity: 1 });
    return this.persist();
  }

  setQuantity(productId, quantity) {
    const id = Number(productId);
    const amount = Math.max(1, Math.min(99, Number(quantity) || 1));
    const item = this.items.find((current) => current.id === id);
    if (!item) return null;
    item.quantity = amount;
    return this.persist();
  }

  remove(productId) {
    const id = Number(productId);
    this.items = this.items.filter((item) => item.id !== id);
    return this.persist();
  }

  clear() {
    this.items = [];
    return this.persist();
  }

  persist() {
    return storage.saveCart(this.items);
  }

  getDetailedItems() {
    return this.items.map((item) => {
      const product = this.products.find((candidate) => candidate.id === item.id);
      return {
        ...item,
        product,
        lineTotal: product ? product.precio * item.quantity : 0
      };
    }).filter((item) => item.product);
  }

  getCount() {
    return this.items.reduce((sum, item) => sum + item.quantity, 0);
  }

  getSubtotal() {
    return this.getDetailedItems().reduce((sum, item) => sum + item.lineTotal, 0);
  }

  getDeliveryFee() {
    return this.items.length ? DELIVERY_FEE : 0;
  }

  getTotal() {
    return this.getSubtotal() + this.getDeliveryFee();
  }
}
