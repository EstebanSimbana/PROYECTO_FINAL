import { restoreSession } from './models/session.js';
import { setupMenu, setupAccordion } from './controllers/navigation.js';
import { setupAccount } from './controllers/account.js';
import { setupStorefront } from './controllers/storefront.js';
import { setupCustomer } from './controllers/customer.js';
import { setupAdmin } from './controllers/admin.js';
import { qs } from './views/dom.js';

setupMenu();
setupAccordion();
setupAccount();
setupStorefront();
setupCustomer();
setupAdmin();

qs('[data-year]').textContent = new Date().getFullYear();
void restoreSession();
