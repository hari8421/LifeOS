import { addDays, addMonths, format, startOfMonth, startOfWeek, subDays } from "date-fns";
import type {
  Budget,
  ChecklistItem,
  Group,
  GroupMember,
  LifeEvent,
  MealPlan,
  MealTemplate,
  Profile,
  ShoppingItem,
  ShoppingList,
  Transaction,
  Workspace,
} from "./types";

export const DEMO_USER_ID = "u-hari";

export const DEMO_PROFILE: Profile = {
  id: DEMO_USER_ID,
  email: "hari@lifeos.app",
  name: "Hari Sharma",
  currency: "INR",
  locale: "en-IN",
  avatarUrl: null,
};

export const DEMO_MEMBERS = {
  hari: { id: "u-hari", name: "Hari Sharma", email: "hari@lifeos.app" },
  aanya: { id: "u-aanya", name: "Aanya Sharma", email: "aanya@lifeos.app" },
  meera: { id: "u-meera", name: "Meera Sharma", email: "meera@lifeos.app" },
  rohan: { id: "u-rohan", name: "Rohan Sharma", email: "rohan@lifeos.app" },
  dev: { id: "u-dev", name: "Dev Patel", email: "dev@lifeos.app" },
  sara: { id: "u-sara", name: "Sara Khan", email: "sara@lifeos.app" },
} as const;

const now = new Date();
const stamp = now.toISOString();
const dateISO = (date: Date) => format(date, "yyyy-MM-dd");
const daysFromNow = (days: number) => dateISO(addDays(now, days));
const recentDate = (daysAgo: number) => {
  const candidate = subDays(now, daysAgo);
  return dateISO(candidate < startOfMonth(now) ? startOfMonth(now) : candidate);
};
const monthStart = format(startOfMonth(now), "yyyy-MM-dd");

function splits(userIds: string[], amount: number) {
  const base = Math.round((amount / Math.max(userIds.length, 1)) * 100) / 100;
  const entries = userIds.map((userId) => ({ userId, amount: base, settled: false }));
  if (entries.length) {
    const diff = Math.round((amount - base * entries.length) * 100) / 100;
    entries[entries.length - 1].amount = Math.round((entries[entries.length - 1].amount + diff) * 100) / 100;
  }
  return entries;
}

const groups: Group[] = [
  {
    id: "g-personal",
    name: "Personal",
    description: "My own space for plans, money and quiet wins.",
    emoji: "🌿",
    color: "sage",
    currency: "INR",
    isPersonal: true,
    ownerId: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "g-family",
    name: "Sharma Family",
    description: "Home, meals, celebrations and everything us.",
    emoji: "🏡",
    color: "terracotta",
    currency: "INR",
    isPersonal: false,
    ownerId: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "g-friends",
    name: "Weekend Crew",
    description: "Trips, potlucks and the good kind of chaos.",
    emoji: "🎒",
    color: "sky",
    currency: "INR",
    isPersonal: false,
    ownerId: DEMO_MEMBERS.dev.id,
    createdAt: stamp,
  },
];

const members: GroupMember[] = [
  {
    id: "gm-personal-hari",
    groupId: "g-personal",
    userId: DEMO_MEMBERS.hari.id,
    name: DEMO_MEMBERS.hari.name,
    email: DEMO_MEMBERS.hari.email,
    role: "owner",
    status: "active",
  },
  {
    id: "gm-family-hari",
    groupId: "g-family",
    userId: DEMO_MEMBERS.hari.id,
    name: DEMO_MEMBERS.hari.name,
    email: DEMO_MEMBERS.hari.email,
    role: "owner",
    status: "active",
  },
  {
    id: "gm-family-aanya",
    groupId: "g-family",
    userId: DEMO_MEMBERS.aanya.id,
    name: DEMO_MEMBERS.aanya.name,
    email: DEMO_MEMBERS.aanya.email,
    role: "admin",
    status: "active",
  },
  {
    id: "gm-family-meera",
    groupId: "g-family",
    userId: DEMO_MEMBERS.meera.id,
    name: DEMO_MEMBERS.meera.name,
    email: DEMO_MEMBERS.meera.email,
    role: "member",
    status: "active",
  },
  {
    id: "gm-family-rohan",
    groupId: "g-family",
    userId: DEMO_MEMBERS.rohan.id,
    name: DEMO_MEMBERS.rohan.name,
    email: DEMO_MEMBERS.rohan.email,
    role: "member",
    status: "active",
  },
  {
    id: "gm-friends-dev",
    groupId: "g-friends",
    userId: DEMO_MEMBERS.dev.id,
    name: DEMO_MEMBERS.dev.name,
    email: DEMO_MEMBERS.dev.email,
    role: "owner",
    status: "active",
  },
  {
    id: "gm-friends-hari",
    groupId: "g-friends",
    userId: DEMO_MEMBERS.hari.id,
    name: DEMO_MEMBERS.hari.name,
    email: DEMO_MEMBERS.hari.email,
    role: "admin",
    status: "active",
  },
  {
    id: "gm-friends-aanya",
    groupId: "g-friends",
    userId: DEMO_MEMBERS.aanya.id,
    name: DEMO_MEMBERS.aanya.name,
    email: DEMO_MEMBERS.aanya.email,
    role: "member",
    status: "active",
  },
  {
    id: "gm-friends-sara",
    groupId: "g-friends",
    userId: DEMO_MEMBERS.sara.id,
    name: DEMO_MEMBERS.sara.name,
    email: DEMO_MEMBERS.sara.email,
    role: "member",
    status: "active",
  },
];

const lists: ShoppingList[] = [
  {
    id: "l-personal-grocery",
    groupId: "g-personal",
    name: "My groceries",
    emoji: "🛒",
    color: "sage",
    kind: "shopping",
    isArchived: false,
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "l-personal-todo",
    groupId: "g-personal",
    name: "Home & to-do",
    emoji: "🧰",
    color: "ochre",
    kind: "todo",
    isArchived: false,
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "l-family-grocery",
    groupId: "g-family",
    name: "Weekly groceries",
    emoji: "🥬",
    color: "sage",
    kind: "shopping",
    isArchived: false,
    createdBy: DEMO_MEMBERS.aanya.id,
    createdAt: stamp,
  },
  {
    id: "l-family-todo",
    groupId: "g-family",
    name: "Home & to-do",
    emoji: "🧰",
    color: "ochre",
    kind: "todo",
    isArchived: false,
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "l-family-festive",
    groupId: "g-family",
    name: "Diwali prep",
    emoji: "🪔",
    color: "terracotta",
    kind: "shopping",
    isArchived: false,
    createdBy: DEMO_MEMBERS.aanya.id,
    createdAt: stamp,
  },
  {
    id: "l-friends-trip",
    groupId: "g-friends",
    name: "Goa trip snacks",
    emoji: "🧳",
    color: "sky",
    kind: "shopping",
    isArchived: false,
    createdBy: DEMO_MEMBERS.dev.id,
    createdAt: stamp,
  },
  {
    id: "l-friends-party",
    groupId: "g-friends",
    name: "Potluck prep",
    emoji: "🎉",
    color: "plum",
    kind: "todo",
    isArchived: false,
    createdBy: DEMO_MEMBERS.sara.id,
    createdAt: stamp,
  },
];

type SeedItem = Omit<ShoppingItem, "id" | "listId" | "createdBy" | "createdAt" | "sortOrder"> & {
  id: string;
  listId: string;
  createdBy?: string;
  sortOrder?: number;
};

const seedItems: SeedItem[] = [
  // Family groceries
  { id: "si-1", listId: "l-family-grocery", name: "Paneer", category: "dairy", quantity: "500", unit: "g", assignedTo: DEMO_MEMBERS.aanya.id, checked: false, checkedBy: null, checkedAt: null, notes: "Fresh, from the deli counter" },
  { id: "si-2", listId: "l-family-grocery", name: "Tomatoes", category: "produce", quantity: "1", unit: "kg", assignedTo: DEMO_MEMBERS.hari.id, checked: false, checkedBy: null, checkedAt: null },
  { id: "si-3", listId: "l-family-grocery", name: "Basmati rice", category: "pantry", quantity: "5", unit: "kg", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-4", listId: "l-family-grocery", name: "Milk", category: "dairy", quantity: "2", unit: "L", checked: true, checkedBy: DEMO_MEMBERS.meera.id, checkedAt: stamp },
  { id: "si-5", listId: "l-family-grocery", name: "Coriander", category: "produce", quantity: "1", unit: "bunch", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-6", listId: "l-family-grocery", name: "Greek yogurt", category: "dairy", quantity: "2", unit: "cups", assignedTo: DEMO_MEMBERS.meera.id, checked: false, checkedBy: null, checkedAt: null },
  { id: "si-7", listId: "l-family-grocery", name: "Ghee", category: "pantry", quantity: "1", unit: "jar", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-8", listId: "l-family-grocery", name: "Whole wheat atta", category: "pantry", quantity: "5", unit: "kg", checked: true, checkedBy: DEMO_MEMBERS.aanya.id, checkedAt: stamp },
  { id: "si-9", listId: "l-family-grocery", name: "Bananas", category: "produce", quantity: "6", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-10", listId: "l-family-grocery", name: "Dish soap", category: "household", quantity: "1", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-11", listId: "l-family-grocery", name: "Eggs", category: "dairy", quantity: "12", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.rohan.id },
  { id: "si-12", listId: "l-family-grocery", name: "Green chillies", category: "produce", quantity: "100", unit: "g", checked: true, checkedBy: DEMO_MEMBERS.hari.id, checkedAt: stamp },
  // Personal groceries
  { id: "si-13", listId: "l-personal-grocery", name: "Rolled oats", category: "pantry", quantity: "1", unit: "kg", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-14", listId: "l-personal-grocery", name: "Almond milk", category: "dairy", quantity: "1", unit: "L", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-15", listId: "l-personal-grocery", name: "Coffee beans", category: "beverages", quantity: "250", unit: "g", checked: true, checkedBy: DEMO_MEMBERS.hari.id, checkedAt: stamp },
  { id: "si-16", listId: "l-personal-grocery", name: "Blueberries", category: "produce", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-17", listId: "l-personal-grocery", name: "Dark chocolate", category: "pantry", checked: false, checkedBy: null, checkedAt: null },
  // Personal to-do
  { id: "si-18", listId: "l-personal-todo", name: "Renew car insurance", category: "other", checked: false, checkedBy: null, checkedAt: null, notes: "Policy renews this month" },
  { id: "si-19", listId: "l-personal-todo", name: "Book dentist appointment", category: "personal", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-20", listId: "l-personal-todo", name: "Fix balcony light", category: "household", checked: true, checkedBy: DEMO_MEMBERS.hari.id, checkedAt: stamp },
  // Family to-do
  { id: "si-21", listId: "l-family-todo", name: "Pay electricity bill", category: "household", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.aanya.id },
  { id: "si-22", listId: "l-family-todo", name: "Call plumber for kitchen sink", category: "household", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.hari.id },
  { id: "si-23", listId: "l-family-todo", name: "Book Diwali decorator", category: "other", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.meera.id },
  { id: "si-24", listId: "l-family-todo", name: "Order pooja thali", category: "other", checked: true, checkedBy: DEMO_MEMBERS.meera.id, checkedAt: stamp },
  // Festive
  { id: "si-25", listId: "l-family-festive", name: "Diyas", category: "other", quantity: "2", unit: "boxes", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-26", listId: "l-family-festive", name: "Marigold garlands", category: "other", quantity: "4", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.aanya.id },
  { id: "si-27", listId: "l-family-festive", name: "Rangoli colours", category: "other", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-28", listId: "l-family-festive", name: "Dry fruits gift boxes", category: "pantry", quantity: "3", checked: false, checkedBy: null, checkedAt: null, notes: "For neighbours" },
  // Friends trip
  { id: "si-29", listId: "l-friends-trip", name: "Road trip snacks", category: "pantry", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.sara.id },
  { id: "si-30", listId: "l-friends-trip", name: "Water bottles", category: "beverages", quantity: "8", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-31", listId: "l-friends-trip", name: "Sunscreen", category: "personal", checked: true, checkedBy: DEMO_MEMBERS.dev.id, checkedAt: stamp },
  { id: "si-32", listId: "l-friends-trip", name: "Playing cards", category: "other", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-33", listId: "l-friends-trip", name: "Cold brew packs", category: "beverages", checked: false, checkedBy: null, checkedAt: null },
  // Friends party
  { id: "si-34", listId: "l-friends-party", name: "Send potluck invites", category: "other", checked: false, checkedBy: null, checkedAt: null, assignedTo: DEMO_MEMBERS.dev.id },
  { id: "si-35", listId: "l-friends-party", name: "Buy ice", category: "other", checked: false, checkedBy: null, checkedAt: null },
  { id: "si-36", listId: "l-friends-party", name: "Clean the patio", category: "household", checked: true, checkedBy: DEMO_MEMBERS.hari.id, checkedAt: stamp },
];

const items: ShoppingItem[] = seedItems.map((item, index) => ({
  ...item,
  createdBy: item.createdBy ?? DEMO_MEMBERS.hari.id,
  sortOrder: item.sortOrder ?? index,
  createdAt: stamp,
}));

const mealTemplates: MealTemplate[] = [
  { id: "mt-poha", groupId: "g-family", name: "Poha & chai", emoji: "🥣", defaultMealType: "breakfast", ingredients: ["Poha", "Peanuts", "Curry leaves", "Lemon", "Tea"], createdBy: DEMO_MEMBERS.aanya.id },
  { id: "mt-rajma", groupId: "g-family", name: "Rajma chawal", emoji: "🍛", defaultMealType: "dinner", ingredients: ["Rajma", "Basmati rice", "Onion", "Tomato", "Ginger garlic"], createdBy: DEMO_MEMBERS.meera.id },
  { id: "mt-paneer", groupId: "g-family", name: "Paneer bhurji", emoji: "🥘", defaultMealType: "dinner", ingredients: ["Paneer", "Onion", "Tomato", "Capsicum", "Roti"], createdBy: DEMO_MEMBERS.hari.id },
  { id: "mt-dosa", groupId: "g-family", name: "Masala dosa", emoji: "🥞", defaultMealType: "breakfast", ingredients: ["Dosa batter", "Potatoes", "Mustard seeds", "Coconut"], createdBy: DEMO_MEMBERS.aanya.id },
  { id: "mt-dal", groupId: "g-family", name: "Dal tadka", emoji: "🍲", defaultMealType: "lunch", ingredients: ["Toor dal", "Ghee", "Garlic", "Cumin", "Rice"], createdBy: DEMO_MEMBERS.hari.id },
  { id: "mt-pasta", groupId: "g-family", name: "Pasta night", emoji: "🍝", defaultMealType: "dinner", ingredients: ["Pasta", "Tomato puree", "Cheese", "Basil", "Garlic"], createdBy: DEMO_MEMBERS.aanya.id },
  { id: "mt-paratha", groupId: "g-family", name: "Aloo paratha", emoji: "🫓", defaultMealType: "breakfast", ingredients: ["Atta", "Potatoes", "Curd", "Butter"], createdBy: DEMO_MEMBERS.meera.id },
  { id: "mt-chole", groupId: "g-family", name: "Chole bhature", emoji: "🍛", defaultMealType: "lunch", ingredients: ["Chickpeas", "Flour", "Onion", "Spices"], createdBy: DEMO_MEMBERS.rohan.id },
  { id: "mt-sandwich", groupId: "g-family", name: "Grilled sandwiches", emoji: "🥪", defaultMealType: "snacks", ingredients: ["Bread", "Cheese", "Cucumber", "Butter"], createdBy: DEMO_MEMBERS.hari.id },
  { id: "mt-fruit", groupId: "g-family", name: "Fruit & yogurt bowl", emoji: "🍓", defaultMealType: "snacks", ingredients: ["Bananas", "Apples", "Yogurt"], createdBy: DEMO_MEMBERS.aanya.id },
  { id: "mt-oats", groupId: "g-personal", name: "Overnight oats", emoji: "🥣", defaultMealType: "breakfast", ingredients: ["Rolled oats", "Almond milk", "Blueberries", "Honey"], createdBy: DEMO_MEMBERS.hari.id },
];

type SeedPlan = Omit<MealPlan, "createdBy"> & { createdBy?: string };
const plans: SeedPlan[] = [];
const weekStart = startOfWeek(now, { weekStartsOn: 1 });
const planKey = new Set<string>();

function addPlan(plan: Omit<SeedPlan, "id"> & { id?: string }) {
  const key = `${plan.groupId}:${plan.date}:${plan.mealType}`;
  if (planKey.has(key)) return;
  planKey.add(key);
  plans.push({
    ...plan,
    id: plan.id ?? `mp-${plans.length + 1}`,
    createdBy: plan.createdBy ?? DEMO_MEMBERS.hari.id,
  });
}

const weekMenu: Record<string, { breakfast?: string; lunch?: string; dinner?: string; snacks?: string }> = {
  "0": { breakfast: "Poha & chai", lunch: "Dal tadka", dinner: "Rajma chawal" },
  "1": { breakfast: "Aloo paratha", lunch: "Chole bhature", dinner: "Pasta night" },
  "2": { breakfast: "Masala dosa", lunch: "Dal tadka", dinner: "Paneer bhurji" },
  "3": { breakfast: "Poha & chai", dinner: "Dal tadka" },
  "4": { breakfast: "Aloo paratha", dinner: "Pasta night", snacks: "Fruit & yogurt bowl" },
  "5": { breakfast: "Masala dosa", lunch: "Chole bhature", dinner: "Paneer bhurji", snacks: "Grilled sandwiches" },
  "6": { breakfast: "Poha & chai", lunch: "Rajma chawal", dinner: "Pasta night" },
};

for (let day = 0; day < 7; day += 1) {
  const date = dateISO(addDays(weekStart, day));
  const menu = weekMenu[String(day)] ?? {};
  (Object.keys(menu) as Array<keyof typeof menu>).forEach((mealType) => {
    const title = menu[mealType];
    if (!title) return;
    const template = mealTemplates.find((item) => item.name === title && item.groupId === "g-family");
    addPlan({
      groupId: "g-family",
      date,
      mealType,
      title,
      emoji: template?.emoji ?? "🍽️",
      templateId: template?.id ?? null,
      ingredients: template?.ingredients ?? [],
      notes: null,
    });
  });
}

// Make sure today feels lived in.
const today = dateISO(now);
const todayFamily: Array<[MealPlan["mealType"], string]> = [
  ["breakfast", "Poha & chai"],
  ["lunch", "Dal tadka"],
  ["dinner", "Paneer bhurji"],
  ["snacks", "Fruit & yogurt bowl"],
];
todayFamily.forEach(([mealType, title]) => {
  const template = mealTemplates.find((item) => item.name === title && item.groupId === "g-family");
  addPlan({
    groupId: "g-family",
    date: today,
    mealType,
    title,
    emoji: template?.emoji ?? "🍽️",
    templateId: template?.id ?? null,
    ingredients: template?.ingredients ?? [],
    notes: null,
  });
});

const oats = mealTemplates.find((item) => item.id === "mt-oats")!;
addPlan({
  groupId: "g-personal",
  date: today,
  mealType: "breakfast",
  title: oats.name,
  emoji: oats.emoji,
  templateId: oats.id,
  ingredients: oats.ingredients,
  notes: null,
});

const mealPlans: MealPlan[] = plans as MealPlan[];

const budgets: Budget[] = [
  { id: "b-personal", groupId: "g-personal", month: monthStart, amount: 30000, createdBy: DEMO_MEMBERS.hari.id },
  { id: "b-family", groupId: "g-family", month: monthStart, amount: 60000, createdBy: DEMO_MEMBERS.hari.id },
  { id: "b-friends", groupId: "g-friends", month: monthStart, amount: 18000, createdBy: DEMO_MEMBERS.dev.id },
];

const events: LifeEvent[] = [
  {
    id: "e-rohan-bday",
    groupId: "g-family",
    title: "Rohan's birthday",
    type: "birthday",
    date: daysFromNow(2),
    endDate: null,
    location: "Home",
    description: "A quiet family dinner, chocolate cake and the usual photo chaos.",
    budget: 6000,
    emoji: "🎂",
    createdBy: DEMO_MEMBERS.aanya.id,
  },
  {
    id: "e-diwali",
    groupId: "g-family",
    title: "Diwali at home",
    type: "function",
    date: daysFromNow(6),
    endDate: null,
    location: "Sharma house",
    description: "Diyas, marigolds, a big thali and far too many sweets.",
    budget: 25000,
    emoji: "🪔",
    createdBy: DEMO_MEMBERS.hari.id,
  },
  {
    id: "e-anniversary",
    groupId: "g-family",
    title: "Aanya & Hari's anniversary",
    type: "anniversary",
    date: daysFromNow(23),
    endDate: null,
    location: "To be decided",
    description: "Twelve years. Let's do something slow and lovely.",
    budget: 30000,
    emoji: "💞",
    createdBy: DEMO_MEMBERS.hari.id,
  },
  {
    id: "e-goa",
    groupId: "g-friends",
    title: "Goa long weekend",
    type: "trip",
    date: daysFromNow(30),
    endDate: daysFromNow(33),
    location: "Assagao, Goa",
    description: "Villa booked. Agenda: beach, cafés, cards, repeat.",
    budget: 45000,
    emoji: "🧭",
    createdBy: DEMO_MEMBERS.dev.id,
  },
  {
    id: "e-meera-bday",
    groupId: "g-family",
    title: "Meera's birthday",
    type: "birthday",
    date: daysFromNow(46),
    endDate: null,
    location: "Pune",
    description: "Video call at 7, flowers delivered in the morning.",
    budget: 5000,
    emoji: "🌻",
    createdBy: DEMO_MEMBERS.hari.id,
  },
  {
    id: "e-cousin-wedding",
    groupId: "g-family",
    title: "Naina's wedding",
    type: "wedding",
    date: daysFromNow(62),
    endDate: daysFromNow(64),
    location: "Jaipur",
    description: "Three days, one outfit per function, zero regrets.",
    budget: 40000,
    emoji: "💍",
    createdBy: DEMO_MEMBERS.meera.id,
  },
];

const checklist: ChecklistItem[] = [
  { id: "ci-1", eventId: "e-rohan-bday", title: "Order chocolate truffle cake", done: true, assignedTo: DEMO_MEMBERS.aanya.id, dueDate: daysFromNow(1), sortOrder: 0 },
  { id: "ci-2", eventId: "e-rohan-bday", title: "Pick up birthday gift", done: false, assignedTo: DEMO_MEMBERS.hari.id, dueDate: daysFromNow(1), sortOrder: 1 },
  { id: "ci-3", eventId: "e-rohan-bday", title: "Book the corner table at Ammi's", done: false, assignedTo: DEMO_MEMBERS.aanya.id, dueDate: daysFromNow(2), sortOrder: 2 },
  { id: "ci-4", eventId: "e-diwali", title: "Buy diyas & rangoli colours", done: false, assignedTo: DEMO_MEMBERS.aanya.id, dueDate: daysFromNow(3), sortOrder: 0 },
  { id: "ci-5", eventId: "e-diwali", title: "Order dry fruit gift boxes", done: true, assignedTo: DEMO_MEMBERS.meera.id, dueDate: daysFromNow(2), sortOrder: 1 },
  { id: "ci-6", eventId: "e-diwali", title: "Book decorator for the balcony", done: false, assignedTo: DEMO_MEMBERS.hari.id, dueDate: daysFromNow(4), sortOrder: 2 },
  { id: "ci-7", eventId: "e-diwali", title: "Plan the Diwali dinner menu", done: false, assignedTo: DEMO_MEMBERS.aanya.id, dueDate: daysFromNow(5), sortOrder: 3 },
  { id: "ci-8", eventId: "e-anniversary", title: "Shortlist a weekend getaway", done: false, assignedTo: DEMO_MEMBERS.hari.id, dueDate: daysFromNow(14), sortOrder: 0 },
  { id: "ci-9", eventId: "e-anniversary", title: "Book dinner reservation", done: false, assignedTo: DEMO_MEMBERS.aanya.id, dueDate: daysFromNow(20), sortOrder: 1 },
  { id: "ci-10", eventId: "e-goa", title: "Confirm villa check-in details", done: true, assignedTo: DEMO_MEMBERS.dev.id, dueDate: daysFromNow(10), sortOrder: 0 },
  { id: "ci-11", eventId: "e-goa", title: "Book airport cabs", done: false, assignedTo: DEMO_MEMBERS.hari.id, dueDate: daysFromNow(18), sortOrder: 1 },
  { id: "ci-12", eventId: "e-goa", title: "Split villa advance", done: true, assignedTo: DEMO_MEMBERS.sara.id, dueDate: daysFromNow(8), sortOrder: 2 },
  { id: "ci-13", eventId: "e-goa", title: "Make a beach-day playlist", done: false, assignedTo: DEMO_MEMBERS.aanya.id, dueDate: daysFromNow(25), sortOrder: 3 },
];

const transactions: Transaction[] = [
  {
    id: "t-1",
    groupId: "g-family",
    type: "expense",
    amount: 4280,
    currency: "INR",
    category: "food",
    description: "Big Basket weekly groceries",
    date: recentDate(3),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.meera.id], 4280),
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-2",
    groupId: "g-family",
    type: "expense",
    amount: 2350,
    currency: "INR",
    category: "bills",
    description: "Electricity bill",
    date: recentDate(4),
    paidBy: DEMO_MEMBERS.aanya.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id], 2350),
    createdBy: DEMO_MEMBERS.aanya.id,
    createdAt: stamp,
  },
  {
    id: "t-3",
    groupId: "g-family",
    type: "expense",
    amount: 3200,
    currency: "INR",
    category: "food",
    description: "Dinner at Ammi's",
    date: recentDate(1),
    paidBy: DEMO_MEMBERS.aanya.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.meera.id, DEMO_MEMBERS.rohan.id], 3200),
    createdBy: DEMO_MEMBERS.aanya.id,
    createdAt: stamp,
  },
  {
    id: "t-4",
    groupId: "g-family",
    type: "expense",
    amount: 5500,
    currency: "INR",
    category: "functions",
    description: "Diwali decor & lights",
    date: recentDate(2),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.meera.id, DEMO_MEMBERS.rohan.id], 5500),
    eventId: "e-diwali",
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-5",
    groupId: "g-family",
    type: "expense",
    amount: 2000,
    currency: "INR",
    category: "travel",
    description: "Petrol top-up",
    date: recentDate(5),
    paidBy: DEMO_MEMBERS.rohan.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.rohan.id], 2000),
    createdBy: DEMO_MEMBERS.rohan.id,
    createdAt: stamp,
  },
  {
    id: "t-6",
    groupId: "g-family",
    type: "expense",
    amount: 1850,
    currency: "INR",
    category: "food",
    description: "Sabzi mandi run",
    date: recentDate(0),
    paidBy: DEMO_MEMBERS.meera.id,
    splitType: "none",
    splitAmong: [],
    createdBy: DEMO_MEMBERS.meera.id,
    createdAt: stamp,
  },
  {
    id: "t-7",
    groupId: "g-personal",
    type: "income",
    amount: 185000,
    currency: "INR",
    category: "other",
    description: "Monthly salary",
    date: recentDate(4),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "none",
    splitAmong: [],
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-8",
    groupId: "g-personal",
    type: "expense",
    amount: 28000,
    currency: "INR",
    category: "rent",
    description: "Apartment rent",
    date: recentDate(3),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "none",
    splitAmong: [],
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-9",
    groupId: "g-personal",
    type: "expense",
    amount: 890,
    currency: "INR",
    category: "food",
    description: "Coffee subscription",
    date: recentDate(2),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "none",
    splitAmong: [],
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-10",
    groupId: "g-personal",
    type: "expense",
    amount: 1299,
    currency: "INR",
    category: "education",
    description: "Kindle books",
    date: recentDate(1),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "none",
    splitAmong: [],
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-11",
    groupId: "g-personal",
    type: "expense",
    amount: 2500,
    currency: "INR",
    category: "health",
    description: "Gym membership",
    date: recentDate(5),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "none",
    splitAmong: [],
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-12",
    groupId: "g-friends",
    type: "expense",
    amount: 9000,
    currency: "INR",
    category: "travel",
    description: "Goa villa advance",
    date: recentDate(4),
    paidBy: DEMO_MEMBERS.dev.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.dev.id, DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.sara.id], 9000),
    eventId: "e-goa",
    createdBy: DEMO_MEMBERS.dev.id,
    createdAt: stamp,
  },
  {
    id: "t-13",
    groupId: "g-friends",
    type: "expense",
    amount: 1450,
    currency: "INR",
    category: "food",
    description: "Road trip snacks",
    date: recentDate(1),
    paidBy: DEMO_MEMBERS.hari.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.dev.id, DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.sara.id], 1450),
    createdBy: DEMO_MEMBERS.hari.id,
    createdAt: stamp,
  },
  {
    id: "t-14",
    groupId: "g-friends",
    type: "expense",
    amount: 3200,
    currency: "INR",
    category: "travel",
    description: "Fuel for the weekend",
    date: recentDate(2),
    paidBy: DEMO_MEMBERS.sara.id,
    splitType: "equal",
    splitAmong: splits([DEMO_MEMBERS.dev.id, DEMO_MEMBERS.hari.id, DEMO_MEMBERS.aanya.id, DEMO_MEMBERS.sara.id], 3200),
    createdBy: DEMO_MEMBERS.sara.id,
    createdAt: stamp,
  },
];

export function createDemoWorkspace(): Workspace {
  return {
    profile: { ...DEMO_PROFILE },
    groups: groups.map((group) => ({ ...group })),
    members: members.map((member) => ({ ...member })),
    lists: lists.map((list) => ({ ...list })),
    items: items.map((item) => ({ ...item })),
    mealPlans: mealPlans.map((plan) => ({ ...plan, ingredients: [...plan.ingredients] })),
    mealTemplates: mealTemplates.map((template) => ({ ...template, ingredients: [...template.ingredients] })),
    budgets: budgets.map((budget) => ({ ...budget })),
    transactions: transactions.map((transaction) => ({
      ...transaction,
      splitAmong: transaction.splitAmong.map((split) => ({ ...split })),
    })),
    events: events.map((event) => ({ ...event })),
    checklist: checklist.map((item) => ({ ...item })),
    reminders: [],
  };
}

export const DEMO_NEXT_MONTH = format(addMonths(now, 1), "MMMM");
