const prefetchedRoutes = new Set();

const ROUTE_LOADERS = {
  '/': () => import('../pages/Dashboard'),
  '/travelers': () => import('../pages/Customer360'),
  '/all-travelers': () => import('../pages/Customer360'),
  '/enquiries': () => import('../pages/Customer360'),
  '/confirmed': () => import('../pages/Customer360'),
  '/past-travelers': () => import('../pages/Customer360'),
  '/customers': () => import('../pages/Customer360'),
  '/experiences': () => import('../pages/TripInventory'),
  '/inventory': () => import('../pages/TripInventory'),
  '/content': () => import('../pages/ContentCommandCentre'),
  '/logbook': () => import('../pages/Logbook'),
  '/leads': () => import('../pages/EnquiriesHub'),
  '/my-leads': () => import('../pages/EnquiriesHub'),
  '/follow-ups': () => import('../pages/EnquiriesHub'),
  '/sales-dashboard': () => import('../pages/SalespersonDashboard'),
  '/organization': () => import('../pages/Settings'),
  '/settings': () => import('../pages/Settings'),
  '/manual': () => import('../pages/UserManual'),
};

export function prefetchRoute(path) {
  if (!path) return;
  const normalized = path.split('?')[0];
  if (prefetchedRoutes.has(normalized)) return;
  const loader = ROUTE_LOADERS[normalized];
  if (!loader) return;
  prefetchedRoutes.add(normalized);
  loader().catch(() => {
    prefetchedRoutes.delete(normalized);
  });
}
