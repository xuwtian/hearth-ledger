// data.js — the household's money: sample data, storage and queries.
// One job: own the data. Views never touch localStorage directly.

// The household, by person. Biscuit is the dog.
export const PEOPLE = [
  { id: 'Maya', name: 'Maya', role: 'Mom · runs the household accounts' },
  { id: 'Jordan', name: 'Jordan', role: 'Dad · brings home the freelance' },
  { id: 'Lily', name: 'Lily', role: 'Daughter, 9 · soccer and books' },
  { id: 'Noah', name: 'Noah', role: 'Son, 6 · board games and school lunches' },
  { id: 'Biscuit', name: 'Biscuit', role: 'The dog · Chief Treat Officer' },
];

export const PERSON_COLORS = {
  Maya: '#2f5d3a',
  Jordan: '#4f7fa3',
  Lily: '#c96f3b',
  Noah: '#d9a441',
  Biscuit: '#6b8e7b',
};

// Sensible person for a transaction that has none (older saved data).
// Rent and bills run through Maya's account; driving and streaming are Jordan's.
export function personFor(tx) {
  if (!tx) return 'Maya';
  if (tx.person && PEOPLE.some((p) => p.id === tx.person)) return tx.person;
  const note = tx.note || '';
  if (note.includes('Maya')) return 'Maya';
  if (note.includes('Jordan')) return 'Jordan';
  switch (tx.category) {
    case 'Transport':
    case 'Subscriptions':
    case 'Fun':
      return 'Jordan';
    case 'Kids':
    case 'Clothing':
      return 'Lily';
    case 'Pets':
      return 'Biscuit';
    default:
      return 'Maya';
  }
}

// Category lists shown in the add/edit form, per transaction type.
export const CATEGORIES = {
  income: ['Paycheck', 'Freelance', 'Refunds', 'Other income'],
  expense: [
    'Housing', 'Groceries', 'Utilities', 'Transport', 'Dining out',
    'Household', 'Health', 'Kids', 'Pets', 'Fun', 'Subscriptions', 'Clothing',
  ],
};

// A soft colour per expense category, used by the donut chart and dots.
export const CATEGORY_COLORS = {
  Housing: '#2f5d3a',
  Groceries: '#7a9b3f',
  Utilities: '#d9a441',
  Transport: '#4f7fa3',
  'Dining out': '#c96f3b',
  Household: '#8a7b68',
  Health: '#a34f6e',
  Kids: '#e07856',
  Pets: '#6b8e7b',
  Fun: '#b98a2f',
  Subscriptions: '#7a6a9b',
  Clothing: '#5b7a6e',
};

// Monthly spending limits the household set for itself.
export const DEFAULT_BUDGETS = {
  Housing: 1450,
  Groceries: 700,
  Utilities: 260,
  Transport: 220,
  'Dining out': 180,
  Household: 150,
  Health: 100,
  Kids: 200,
  Pets: 90,
  Fun: 120,
  Subscriptions: 65,
  Clothing: 80,
};

const STORAGE_KEY = 'hearth-ledger-v1';

// Realistic demo data for one household (Maya and Jordan, two kids, one dog)
// covering June–November 2026, so the charts have a history to show.
const SAMPLE = [
  // ---- June 2026 ----
  { id: 's-001', person: 'Maya', date: '2026-06-02', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Jun 1–15' },
  { id: 's-002', person: 'Jordan', date: '2026-06-05', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Jun 1–15' },
  { id: 's-003', person: 'Maya', date: '2026-06-16', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Jun 16–30' },
  { id: 's-004', person: 'Jordan', date: '2026-06-19', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Jun 16–30' },
  { id: 's-005', person: 'Maya', date: '2026-06-01', type: 'expense', category: 'Housing', amount: 1450, note: 'June rent' },
  { id: 's-006', person: 'Maya', date: '2026-06-06', type: 'expense', category: 'Groceries', amount: 312.4, note: 'Groceries, first half of June' },
  { id: 's-007', person: 'Maya', date: '2026-06-20', type: 'expense', category: 'Groceries', amount: 298.15, note: 'Groceries, second half of June' },
  { id: 's-008', person: 'Maya', date: '2026-06-10', type: 'expense', category: 'Utilities', amount: 231.6, note: 'Electric, water, internet' },
  { id: 's-009', person: 'Jordan', date: '2026-06-14', type: 'expense', category: 'Transport', amount: 186.3, note: 'Gas and metro' },
  { id: 's-010', person: 'Maya', date: '2026-06-12', type: 'expense', category: 'Dining out', amount: 142.8, note: 'Takeout and one dinner out' },
  { id: 's-011', person: 'Lily', date: '2026-06-22', type: 'expense', category: 'Kids', amount: 96.5, note: 'Summer camp deposit' },
  { id: 's-012', person: 'Biscuit', date: '2026-06-25', type: 'expense', category: 'Pets', amount: 58.2, note: 'Dog food and treats' },
  // ---- July 2026 ----
  { id: 's-013', person: 'Maya', date: '2026-07-02', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Jul 1–15' },
  { id: 's-014', person: 'Jordan', date: '2026-07-05', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Jul 1–15' },
  { id: 's-015', person: 'Maya', date: '2026-07-16', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Jul 16–31' },
  { id: 's-016', person: 'Jordan', date: '2026-07-19', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Jul 16–31' },
  { id: 's-017', person: 'Jordan', date: '2026-07-11', type: 'income', category: 'Freelance', amount: 480, note: 'Jordan — weekend design job' },
  { id: 's-018', person: 'Maya', date: '2026-07-01', type: 'expense', category: 'Housing', amount: 1450, note: 'July rent' },
  { id: 's-019', person: 'Maya', date: '2026-07-07', type: 'expense', category: 'Groceries', amount: 341.9, note: 'Groceries, first half of July' },
  { id: 's-020', person: 'Maya', date: '2026-07-21', type: 'expense', category: 'Groceries', amount: 322.45, note: 'Groceries, second half of July' },
  { id: 's-021', person: 'Maya', date: '2026-07-09', type: 'expense', category: 'Utilities', amount: 268.2, note: 'Electric, water, internet' },
  { id: 's-022', person: 'Jordan', date: '2026-07-15', type: 'expense', category: 'Transport', amount: 214.7, note: 'Gas, metro, one parking ticket' },
  { id: 's-023', person: 'Maya', date: '2026-07-18', type: 'expense', category: 'Dining out', amount: 176.4, note: 'Birthday dinner and takeout' },
  { id: 's-024', person: 'Lily', date: '2026-07-24', type: 'expense', category: 'Fun', amount: 84, note: 'Zoo tickets for the kids' },
  { id: 's-025', person: 'Maya', date: '2026-07-28', type: 'expense', category: 'Health', amount: 42.3, note: 'Pharmacy' },
  // ---- August 2026 ----
  { id: 's-026', person: 'Maya', date: '2026-08-02', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Aug 1–15' },
  { id: 's-027', person: 'Jordan', date: '2026-08-05', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Aug 1–15' },
  { id: 's-028', person: 'Maya', date: '2026-08-16', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Aug 16–31' },
  { id: 's-029', person: 'Jordan', date: '2026-08-19', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Aug 16–31' },
  { id: 's-030', person: 'Maya', date: '2026-08-01', type: 'expense', category: 'Housing', amount: 1450, note: 'August rent' },
  { id: 's-031', person: 'Maya', date: '2026-08-08', type: 'expense', category: 'Groceries', amount: 356.2, note: 'Groceries, first half of August' },
  { id: 's-032', person: 'Maya', date: '2026-08-22', type: 'expense', category: 'Groceries', amount: 318.75, note: 'Groceries, second half of August' },
  { id: 's-033', person: 'Maya', date: '2026-08-11', type: 'expense', category: 'Utilities', amount: 244.9, note: 'Electric, water, internet' },
  { id: 's-034', person: 'Jordan', date: '2026-08-13', type: 'expense', category: 'Transport', amount: 198.4, note: 'Gas and metro' },
  { id: 's-035', person: 'Maya', date: '2026-08-16', type: 'expense', category: 'Dining out', amount: 158.6, note: 'Takeout and a lunch out' },
  { id: 's-036', person: 'Noah', date: '2026-08-20', type: 'expense', category: 'Kids', amount: 184.3, note: 'Back-to-school supplies' },
  { id: 's-037', person: 'Maya', date: '2026-08-26', type: 'expense', category: 'Household', amount: 96.8, note: 'New shower curtain, towels' },
  { id: 's-038', person: 'Biscuit', date: '2026-08-29', type: 'expense', category: 'Pets', amount: 74.5, note: 'Vet visit and dog food' },
  // ---- September 2026 ----
  { id: 's-039', person: 'Maya', date: '2026-09-02', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Sep 1–15' },
  { id: 's-040', person: 'Jordan', date: '2026-09-05', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Sep 1–15' },
  { id: 's-041', person: 'Maya', date: '2026-09-16', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Sep 16–30' },
  { id: 's-042', person: 'Jordan', date: '2026-09-19', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Sep 16–30' },
  { id: 's-043', person: 'Jordan', date: '2026-09-25', type: 'income', category: 'Freelance', amount: 410, note: 'Jordan — logo refresh for a cafe' },
  { id: 's-044', person: 'Maya', date: '2026-09-01', type: 'expense', category: 'Housing', amount: 1450, note: 'September rent' },
  { id: 's-045', person: 'Maya', date: '2026-09-03', type: 'expense', category: 'Groceries', amount: 128.4, note: 'Weekly shop — Green Market' },
  { id: 's-046', person: 'Maya', date: '2026-09-07', type: 'expense', category: 'Groceries', amount: 86.2, note: 'Weekly shop — Green Market' },
  { id: 's-047', person: 'Maya', date: '2026-09-10', type: 'expense', category: 'Groceries', amount: 142.75, note: 'Weekly shop — Green Market' },
  { id: 's-048', person: 'Maya', date: '2026-09-14', type: 'expense', category: 'Groceries', amount: 96.5, note: 'Weekly shop — Green Market' },
  { id: 's-049', person: 'Maya', date: '2026-09-18', type: 'expense', category: 'Groceries', amount: 118.3, note: 'Weekly shop — Green Market' },
  { id: 's-050', person: 'Maya', date: '2026-09-21', type: 'expense', category: 'Groceries', amount: 74.6, note: 'Weekly shop — Green Market' },
  { id: 's-051', person: 'Maya', date: '2026-09-25', type: 'expense', category: 'Groceries', amount: 58.4, note: 'Weekly shop — Green Market' },
  { id: 's-052', person: 'Maya', date: '2026-09-05', type: 'expense', category: 'Utilities', amount: 86.4, note: 'Electric bill' },
  { id: 's-053', person: 'Maya', date: '2026-09-08', type: 'expense', category: 'Utilities', amount: 65, note: 'Internet' },
  { id: 's-054', person: 'Maya', date: '2026-09-12', type: 'expense', category: 'Utilities', amount: 42.3, note: 'Water bill' },
  { id: 's-055', person: 'Jordan', date: '2026-09-04', type: 'expense', category: 'Transport', amount: 45, note: 'Gas' },
  { id: 's-056', person: 'Jordan', date: '2026-09-11', type: 'expense', category: 'Transport', amount: 56, note: 'Metro cards' },
  { id: 's-057', person: 'Jordan', date: '2026-09-17', type: 'expense', category: 'Transport', amount: 42.5, note: 'Gas' },
  { id: 's-058', person: 'Jordan', date: '2026-09-09', type: 'expense', category: 'Transport', amount: 210, note: 'Annual car registration' },
  { id: 's-059', person: 'Maya', date: '2026-09-06', type: 'expense', category: 'Dining out', amount: 38.5, note: 'Pizza night' },
  { id: 's-060', person: 'Maya', date: '2026-09-13', type: 'expense', category: 'Dining out', amount: 42.9, note: 'Takeout Thai' },
  { id: 's-061', person: 'Jordan', date: '2026-09-19', type: 'expense', category: 'Dining out', amount: 58, note: 'Dinner with friends' },
  { id: 's-062', person: 'Lily', date: '2026-09-15', type: 'expense', category: 'Kids', amount: 180, note: 'Fall soccer registration' },
  { id: 's-063', person: 'Jordan', date: '2026-09-22', type: 'expense', category: 'Health', amount: 35, note: 'Dentist copay' },
  { id: 's-064', person: 'Jordan', date: '2026-09-27', type: 'expense', category: 'Fun', amount: 28, note: 'Movie night' },
  // ---- October 2026 ----
  { id: 's-065', person: 'Maya', date: '2026-10-02', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Oct 1–15' },
  { id: 's-066', person: 'Jordan', date: '2026-10-05', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Oct 1–15' },
  { id: 's-067', person: 'Maya', date: '2026-10-16', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Oct 16–31' },
  { id: 's-068', person: 'Jordan', date: '2026-10-19', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Oct 16–31' },
  { id: 's-069', person: 'Jordan', date: '2026-10-23', type: 'income', category: 'Freelance', amount: 320, note: 'Jordan — website fix' },
  { id: 's-070', person: 'Maya', date: '2026-10-01', type: 'expense', category: 'Housing', amount: 1450, note: 'October rent' },
  { id: 's-071', person: 'Maya', date: '2026-10-03', type: 'expense', category: 'Groceries', amount: 131.2, note: 'Weekly shop — Green Market' },
  { id: 's-072', person: 'Maya', date: '2026-10-07', type: 'expense', category: 'Groceries', amount: 92.45, note: 'Weekly shop — Green Market' },
  { id: 's-073', person: 'Maya', date: '2026-10-10', type: 'expense', category: 'Groceries', amount: 148.9, note: 'Weekly shop — Green Market' },
  { id: 's-074', person: 'Maya', date: '2026-10-14', type: 'expense', category: 'Groceries', amount: 88.3, note: 'Weekly shop — Green Market' },
  { id: 's-075', person: 'Maya', date: '2026-10-18', type: 'expense', category: 'Groceries', amount: 121.6, note: 'Weekly shop — Green Market' },
  { id: 's-076', person: 'Maya', date: '2026-10-21', type: 'expense', category: 'Groceries', amount: 69.8, note: 'Weekly shop — Green Market' },
  { id: 's-077', person: 'Maya', date: '2026-10-25', type: 'expense', category: 'Groceries', amount: 104.35, note: 'Weekly shop — Green Market' },
  { id: 's-078', person: 'Maya', date: '2026-10-28', type: 'expense', category: 'Groceries', amount: 61.5, note: 'Weekly shop — Green Market' },
  { id: 's-079', person: 'Maya', date: '2026-10-05', type: 'expense', category: 'Utilities', amount: 91.2, note: 'Electric bill' },
  { id: 's-080', person: 'Maya', date: '2026-10-08', type: 'expense', category: 'Utilities', amount: 65, note: 'Internet' },
  { id: 's-081', person: 'Maya', date: '2026-10-12', type: 'expense', category: 'Utilities', amount: 44.1, note: 'Water bill' },
  { id: 's-082', person: 'Jordan', date: '2026-10-04', type: 'expense', category: 'Transport', amount: 48, note: 'Gas' },
  { id: 's-083', person: 'Jordan', date: '2026-10-11', type: 'expense', category: 'Transport', amount: 56, note: 'Metro cards' },
  { id: 's-084', person: 'Jordan', date: '2026-10-17', type: 'expense', category: 'Transport', amount: 41.75, note: 'Gas' },
  { id: 's-085', person: 'Maya', date: '2026-10-06', type: 'expense', category: 'Dining out', amount: 36.4, note: 'Pizza night' },
  { id: 's-086', person: 'Maya', date: '2026-10-15', type: 'expense', category: 'Dining out', amount: 44.2, note: 'Takeout Thai' },
  { id: 's-087', person: 'Jordan', date: '2026-10-22', type: 'expense', category: 'Dining out', amount: 52.6, note: 'Lunch with Sam' },
  { id: 's-088', person: 'Maya', date: '2026-10-09', type: 'expense', category: 'Household', amount: 41.2, note: 'Cleaning supplies' },
  { id: 's-089', person: 'Maya', date: '2026-10-13', type: 'expense', category: 'Health', amount: 28.9, note: 'Pharmacy' },
  { id: 's-090', person: 'Noah', date: '2026-10-20', type: 'expense', category: 'Kids', amount: 45, note: 'School lunches' },
  { id: 's-091', person: 'Biscuit', date: '2026-10-24', type: 'expense', category: 'Pets', amount: 42.3, note: 'Dog food' },
  { id: 's-092', person: 'Noah', date: '2026-10-27', type: 'expense', category: 'Fun', amount: 31.5, note: 'Board game night' },
  { id: 's-093', person: 'Jordan', date: '2026-10-30', type: 'expense', category: 'Subscriptions', amount: 29.97, note: 'Streaming, music, cloud' },
  { id: 's-094', person: 'Lily', date: '2026-10-31', type: 'expense', category: 'Clothing', amount: 64.8, note: 'Rain boots for the kids' },
  // ---- November 2026 (through Nov 28) ----
  { id: 's-095', person: 'Maya', date: '2026-11-02', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Nov 1–15' },
  { id: 's-096', person: 'Jordan', date: '2026-11-06', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Nov 1–15' },
  { id: 's-097', person: 'Jordan', date: '2026-11-09', type: 'income', category: 'Freelance', amount: 640, note: 'Jordan — logo design for a bakery' },
  { id: 's-098', person: 'Maya', date: '2026-11-12', type: 'income', category: 'Refunds', amount: 48, note: 'Returned blender' },
  { id: 's-099', person: 'Maya', date: '2026-11-16', type: 'income', category: 'Paycheck', amount: 2850, note: 'Maya — salary, Nov 16–30' },
  { id: 's-100', person: 'Jordan', date: '2026-11-20', type: 'income', category: 'Paycheck', amount: 1850, note: 'Jordan — salary, Nov 16–30' },
  { id: 's-101', person: 'Jordan', date: '2026-11-23', type: 'income', category: 'Freelance', amount: 320, note: 'Jordan — website fix' },
  { id: 's-102', person: 'Maya', date: '2026-11-01', type: 'expense', category: 'Housing', amount: 1450, note: 'November rent' },
  { id: 's-103', person: 'Maya', date: '2026-11-03', type: 'expense', category: 'Groceries', amount: 128.4, note: 'Weekly shop — Green Market' },
  { id: 's-104', person: 'Maya', date: '2026-11-05', type: 'expense', category: 'Utilities', amount: 86.4, note: 'Electric bill' },
  { id: 's-105', person: 'Jordan', date: '2026-11-04', type: 'expense', category: 'Transport', amount: 45, note: 'Gas' },
  { id: 's-106', person: 'Lily', date: '2026-11-05', type: 'expense', category: 'Kids', amount: 45, note: 'School lunches' },
  { id: 's-107', person: 'Maya', date: '2026-11-06', type: 'expense', category: 'Dining out', amount: 38.5, note: 'Pizza night' },
  { id: 's-108', person: 'Maya', date: '2026-11-07', type: 'expense', category: 'Groceries', amount: 86.2, note: 'Weekly shop — Green Market' },
  { id: 's-109', person: 'Maya', date: '2026-11-07', type: 'expense', category: 'Household', amount: 32.1, note: 'Cleaning supplies' },
  { id: 's-110', person: 'Maya', date: '2026-11-08', type: 'expense', category: 'Utilities', amount: 65, note: 'Internet' },
  { id: 's-111', person: 'Biscuit', date: '2026-11-08', type: 'expense', category: 'Pets', amount: 42.3, note: 'Dog food' },
  { id: 's-112', person: 'Jordan', date: '2026-11-09', type: 'expense', category: 'Transport', amount: 128, note: 'Car insurance, 6 months' },
  { id: 's-113', person: 'Maya', date: '2026-11-10', type: 'expense', category: 'Groceries', amount: 142.75, note: 'Weekly shop — Green Market' },
  { id: 's-114', person: 'Maya', date: '2026-11-10', type: 'expense', category: 'Health', amount: 24.6, note: 'Pharmacy' },
  { id: 's-115', person: 'Jordan', date: '2026-11-11', type: 'expense', category: 'Transport', amount: 56, note: 'Metro cards' },
  { id: 's-116', person: 'Maya', date: '2026-11-12', type: 'expense', category: 'Utilities', amount: 42.3, note: 'Water bill' },
  { id: 's-117', person: 'Noah', date: '2026-11-12', type: 'expense', category: 'Kids', amount: 60, note: 'Soccer fees' },
  { id: 's-118', person: 'Jordan', date: '2026-11-13', type: 'expense', category: 'Dining out', amount: 24.75, note: 'Lunch with Sam' },
  { id: 's-119', person: 'Maya', date: '2026-11-13', type: 'expense', category: 'Household', amount: 185, note: 'Plumber — fixed the kitchen tap' },
  { id: 's-120', person: 'Maya', date: '2026-11-14', type: 'expense', category: 'Groceries', amount: 96.5, note: 'Weekly shop — Green Market' },
  { id: 's-121', person: 'Maya', date: '2026-11-14', type: 'expense', category: 'Fun', amount: 28, note: 'Movie night' },
  { id: 's-122', person: 'Maya', date: '2026-11-15', type: 'expense', category: 'Dining out', amount: 42.9, note: 'Takeout Thai' },
  { id: 's-123', person: 'Jordan', date: '2026-11-15', type: 'expense', category: 'Subscriptions', amount: 15.99, note: 'Streaming' },
  { id: 's-124', person: 'Maya', date: '2026-11-16', type: 'expense', category: 'Household', amount: 18.75, note: 'Light bulbs and batteries' },
  { id: 's-125', person: 'Jordan', date: '2026-11-17', type: 'expense', category: 'Transport', amount: 42.5, note: 'Gas' },
  { id: 's-126', person: 'Lily', date: '2026-11-17', type: 'expense', category: 'Clothing', amount: 86.4, note: 'Winter jackets for the kids' },
  { id: 's-127', person: 'Maya', date: '2026-11-18', type: 'expense', category: 'Groceries', amount: 118.3, note: 'Weekly shop — Green Market' },
  { id: 's-128', person: 'Maya', date: '2026-11-18', type: 'expense', category: 'Health', amount: 35, note: 'Dentist copay' },
  { id: 's-129', person: 'Maya', date: '2026-11-19', type: 'expense', category: 'Utilities', amount: 58.75, note: 'Gas bill' },
  { id: 's-130', person: 'Noah', date: '2026-11-20', type: 'expense', category: 'Kids', amount: 28.9, note: 'Books' },
  { id: 's-131', person: 'Maya', date: '2026-11-21', type: 'expense', category: 'Groceries', amount: 74.6, note: 'Weekly shop — Green Market' },
  { id: 's-132', person: 'Biscuit', date: '2026-11-21', type: 'expense', category: 'Pets', amount: 65, note: 'Vet checkup for Biscuit' },
  { id: 's-133', person: 'Maya', date: '2026-11-22', type: 'expense', category: 'Dining out', amount: 16.4, note: 'Coffee and pastries' },
  { id: 's-134', person: 'Maya', date: '2026-11-23', type: 'expense', category: 'Household', amount: 27.4, note: 'New towels' },
  { id: 's-135', person: 'Jordan', date: '2026-11-24', type: 'expense', category: 'Transport', amount: 18, note: 'Parking' },
  { id: 's-136', person: 'Maya', date: '2026-11-25', type: 'expense', category: 'Groceries', amount: 58.4, note: 'Weekly shop — Green Market' },
  { id: 's-137', person: 'Noah', date: '2026-11-26', type: 'expense', category: 'Fun', amount: 22.5, note: 'Board game' },
  { id: 's-138', person: 'Jordan', date: '2026-11-27', type: 'expense', category: 'Dining out', amount: 58, note: 'Dinner with friends' },
  { id: 's-139', person: 'Jordan', date: '2026-11-03', type: 'expense', category: 'Subscriptions', amount: 10.99, note: 'Music' },
  { id: 's-140', person: 'Jordan', date: '2026-11-15', type: 'expense', category: 'Subscriptions', amount: 2.99, note: 'Cloud storage' },
];

// ---- store ----

function clone(x) {
  return JSON.parse(JSON.stringify(x));
}

function defaultState() {
  return { transactions: clone(SAMPLE), budgets: { ...DEFAULT_BUDGETS } };
}

let state = null;

export function load() {
  if (state) return state;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions) && parsed.budgets) {
        // Backfill a person on rows saved before people existed.
        for (const t of parsed.transactions) t.person = personFor(t);
        state = parsed;
        return state;
      }
    }
  } catch (e) {
    // corrupted storage: fall through to demo data
  }
  state = defaultState();
  save();
  return state;
}

export function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // storage full or unavailable: keep working in memory
  }
}

export function resetDemo() {
  state = defaultState();
  save();
  return state;
}

export function clearAll() {
  state = { transactions: [], budgets: { ...DEFAULT_BUDGETS } };
  save();
  return state;
}

export function allTransactions() {
  return load().transactions.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function months() {
  const set = new Set(allTransactions().map((t) => t.date.slice(0, 7)));
  return [...set].sort();
}

export function latestMonth() {
  const ms = months();
  return ms.length ? ms[ms.length - 1] : new Date().toISOString().slice(0, 7);
}

export function transactionsFor(ym) {
  return allTransactions().filter((t) => t.date.slice(0, 7) === ym);
}

export function addTransaction(tx) {
  const item = {
    id: 'u-' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36),
    date: tx.date,
    type: tx.type,
    category: tx.category,
    person: personFor({ ...tx, person: tx.person }),
    amount: Math.round(Number(tx.amount) * 100) / 100,
    note: (tx.note || '').trim(),
  };
  load().transactions.push(item);
  save();
  return item;
}

export function updateTransaction(id, patch) {
  const list = load().transactions;
  const i = list.findIndex((t) => t.id === id);
  if (i === -1) return null;
  list[i] = {
    ...list[i],
    date: patch.date,
    type: patch.type,
    category: patch.category,
    person: personFor({ ...patch, person: patch.person }),
    amount: Math.round(Number(patch.amount) * 100) / 100,
    note: (patch.note || '').trim(),
  };
  save();
  return list[i];
}

export function deleteTransaction(id) {
  const list = load().transactions;
  const i = list.findIndex((t) => t.id === id);
  if (i === -1) return false;
  list.splice(i, 1);
  save();
  return true;
}

export function getBudgets() {
  return { ...load().budgets };
}

export function setBudget(category, limit) {
  const v = Math.max(0, Math.round(Number(limit) || 0));
  load().budgets[category] = v;
  save();
  return v;
}

export function summary(ym) {
  const list = transactionsFor(ym);
  let income = 0;
  let spending = 0;
  for (const t of list) {
    if (t.type === 'income') income += t.amount;
    else spending += t.amount;
  }
  income = Math.round(income * 100) / 100;
  spending = Math.round(spending * 100) / 100;
  const balance = Math.round((income - spending) * 100) / 100;
  const rate = income > 0 ? Math.round(((income - spending) / income) * 100) : 0;
  return { income, spending, balance, rate, count: list.length };
}

export function spendingByCategory(ym) {
  const out = {};
  for (const t of transactionsFor(ym)) {
    if (t.type !== 'expense') continue;
    out[t.category] = Math.round(((out[t.category] || 0) + t.amount) * 100) / 100;
  }
  return Object.entries(out)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

// This month, per person: what each of them spent and earned, how many
// entries, and their biggest category. Shared fixed costs (Housing and
// Utilities) are reported separately — they run through Maya's account.
export function spendingByPerson(ym) {
  const list = transactionsFor(ym);
  const out = PEOPLE.map((p) => ({
    ...p,
    spent: 0,
    income: 0,
    count: 0,
    topCategory: null,
    topAmount: 0,
  }));
  const byId = Object.fromEntries(out.map((p) => [p.id, p]));
  const perCat = {};
  for (const t of list) {
    const p = byId[personFor(t)];
    if (!p) continue;
    p.count++;
    if (t.type === 'income') p.income = Math.round((p.income + t.amount) * 100) / 100;
    else {
      p.spent = Math.round((p.spent + t.amount) * 100) / 100;
      const k = `${p.id}|${t.category}`;
      perCat[k] = Math.round(((perCat[k] || 0) + t.amount) * 100) / 100;
      if (perCat[k] > p.topAmount) {
        p.topAmount = perCat[k];
        p.topCategory = t.category;
      }
    }
  }
  return out;
}

export function sharedFixedCosts(ym) {
  const byCat = spendingByCategory(ym);
  const map = Object.fromEntries(byCat.map((c) => [c.category, c.amount]));
  return {
    housing: map.Housing || 0,
    utilities: map.Utilities || 0,
    total: Math.round(((map.Housing || 0) + (map.Utilities || 0)) * 100) / 100,
  };
}

// What-if math: cutting a category's monthly spend by pct% saves this much.
// Computed from the real figures, never hard-coded.
export function cutSaving(spent, pct) {
  return Math.round(spent * pct) / 100;
}

// A whole what-if scenario for a month: cuts is {category: pct}.
// Returns per-category rows plus the totals the page shows.
export function whatIfTotals(ym, cuts) {
  const byCat = spendingByCategory(ym);
  const housing = (byCat.find((c) => c.category === 'Housing') || { amount: 0 }).amount;
  let monthly = 0;
  const rows = byCat
    .filter((c) => c.category !== 'Housing')
    .map((c) => {
      const cut = cuts[c.category] || 0;
      const saved = cutSaving(c.amount, cut);
      monthly = Math.round((monthly + saved) * 100) / 100;
      return { ...c, cut, saved };
    });
  const s = summary(ym);
  const yearly = Math.round(monthly * 12 * 100) / 100;
  return {
    rows,
    monthly,
    yearly,
    newSpending: Math.round((s.spending - monthly) * 100) / 100,
    newBalance: Math.round((s.balance + monthly) * 100) / 100,
    newRate: s.income > 0 ? Math.round(((s.balance + monthly) / s.income) * 100) : 0,
    income: s.income,
    spending: s.spending,
    balance: s.balance,
    housing,
    rentMonths: housing > 0 ? yearly / housing : null,
  };
}

export function lastMonths(ym, n) {
  const out = [];
  let cur = ym;
  for (let i = 0; i < n; i++) {
    out.unshift(cur);
    const [y, m] = cur.split('-').map(Number);
    const d = new Date(Date.UTC(y, m - 2, 1));
    cur = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  }
  return out;
}

export function toCSV(ym) {
  const rows = [['Date', 'Type', 'Category', 'Person', 'Amount', 'Note']];
  for (const t of transactionsFor(ym).slice().reverse()) {
    const note = '"' + String(t.note || '').replace(/"/g, '""') + '"';
    rows.push([t.date, t.type, t.category, personFor(t), t.amount.toFixed(2), note]);
  }
  return rows.map((r) => r.join(',')).join('\n');
}
