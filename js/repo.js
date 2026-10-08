import { productCache } from './storage.js';

const DATA_URL = './data/productos.json';

export async function loadProducts() {
  try {
    const response = await fetch(DATA_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error(`No se pudo leer productos.json (${response.status})`);

    const products = await response.json();
    if (!Array.isArray(products)) throw new Error('El archivo de productos no contiene una lista válida.');

    try {
      await productCache.save(products);
    } catch (cacheError) {
      console.warn('No fue posible actualizar IndexedDB:', cacheError);
    }

    return { products, source: 'json' };
  } catch (error) {
    console.warn('No se pudo cargar el JSON; se intentará usar IndexedDB.', error);
    try {
      const cached = await productCache.getAll();
      if (cached.length) return { products: cached, source: 'indexeddb' };
    } catch (cacheError) {
      console.warn('No fue posible leer IndexedDB:', cacheError);
    }
    throw error;
  }
}
