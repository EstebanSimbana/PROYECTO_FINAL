const CART_KEY = 'violetta_cart';
const UPDATED_KEY = 'violetta_cart_updated';
const FILTER_KEY = 'violetta_filter';
const COOKIE_CONTACT = 'violetta_contacto';
const DB_NAME = 'ViolettaDB';
const DB_VERSION = 2;
const STORE_PRODUCTS = 'productos';
const STORE_ORDERS = 'pedidos';

export const storage = {
  getCart() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) ?? [];
    } catch {
      return [];
    }
  },

  saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    const updatedAt = new Date().toISOString();
    localStorage.setItem(UPDATED_KEY, updatedAt);
    return updatedAt;
  },

  getLastUpdated() {
    return localStorage.getItem(UPDATED_KEY);
  },

  getFilter() {
    return sessionStorage.getItem(FILTER_KEY) || 'todos';
  },

  saveFilter(filter) {
    sessionStorage.setItem(FILTER_KEY, filter);
  },

  setContactPreference(value) {
    const maxAge = 60 * 60 * 24 * 30;
    document.cookie = `${COOKIE_CONTACT}=${encodeURIComponent(value)}; max-age=${maxAge}; path=/; SameSite=Lax`;
  },

  getContactPreference() {
    const match = document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith(`${COOKIE_CONTACT}=`));
    return match ? decodeURIComponent(match.split('=')[1]) : '';
  }
};

const openDB = () => new Promise((resolve, reject) => {
  if (!('indexedDB' in window)) {
    reject(new Error('IndexedDB no está disponible en este navegador.'));
    return;
  }

  const request = indexedDB.open(DB_NAME, DB_VERSION);
  request.onerror = () => reject(request.error);
  request.onsuccess = () => resolve(request.result);
  request.onupgradeneeded = () => {
    const db = request.result;
    if (!db.objectStoreNames.contains(STORE_PRODUCTS)) {
      db.createObjectStore(STORE_PRODUCTS, { keyPath: 'id' });
    }
    if (!db.objectStoreNames.contains(STORE_ORDERS)) {
      db.createObjectStore(STORE_ORDERS, { keyPath: 'id' });
    }
  };
});

export const productCache = {
  async save(products) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PRODUCTS, 'readwrite');
      const store = tx.objectStore(STORE_PRODUCTS);
      store.clear();
      products.forEach((product) => store.put(product));
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  },

  async getAll() {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_PRODUCTS, 'readonly');
      const request = tx.objectStore(STORE_PRODUCTS).getAll();
      request.onsuccess = () => {
        db.close();
        resolve(request.result || []);
      };
      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  }
};


export const orderStore = {
  async save(order) {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ORDERS, 'readwrite');
      tx.objectStore(STORE_ORDERS).put(order);
      tx.oncomplete = () => { db.close(); resolve(order); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
};
