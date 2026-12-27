// Shared constants. Editors do not need to touch this file.
export const STORAGE_KEY = 'dcl-lang';
export const SEARCH_DEBOUNCE_MS = 250;
export const ROLE_ORDER = ['director', 'faculty', 'postdoc', 'researcher', 'staff', 'phd', 'ms', 'undergrad', 'collaborator'];
// People tabs (BLUEPRINT §4.6, D23). `alumni` is a status, not a role.
export const ROLE_GROUPS = [
  { id: 'all', roles: null },
  { id: 'faculty', roles: ['director', 'faculty'] },
  { id: 'researchers', roles: ['postdoc', 'researcher', 'staff'] },
  { id: 'grad', roles: ['phd', 'ms'] },
  { id: 'undergrad', roles: ['undergrad'] },
  { id: 'collaborators', roles: ['collaborator'] },
  { id: 'alumni', roles: null }
];
export const STATUS_ORDER = ['active', 'planned', 'completed'];
export const PUB_TYPES = ['journal', 'conference', 'preprint', 'report', 'book', 'chapter'];
export const NEWS_CATEGORIES = ['notice', 'news', 'event', 'media', 'award'];
export const TOOL_KINDS = ['dataset', 'software', 'dashboard', 'codebook', 'instrument'];
export const TOOL_ACCESS = ['open', 'on-request', 'restricted'];
export const NEW_BADGE_DAYS = 30;
export const DEADLINE_SOON_DAYS = 14;
export const EARLIER_YEARS = 5; // years older than this go under "Earlier"
export const ICONS = 'assets/img/icons.svg';
export const isDev = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
