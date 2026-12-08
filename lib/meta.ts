import type {
  EventType,
  MealType,
  ShoppingCategory,
  TransactionCategory,
} from "./types";

export const SHOPPING_CATEGORIES: {
  value: ShoppingCategory;
  label: string;
  emoji: string;
  tint: string;
}[] = [
  { value: "produce", label: "Fruit & veg", emoji: "🥬", tint: "bg-[#eaf2e4]" },
  { value: "dairy", label: "Dairy & eggs", emoji: "🥛", tint: "bg-[#eef3f7]" },
  { value: "bakery", label: "Bakery", emoji: "🥖", tint: "bg-[#f7efdf]" },
  { value: "meat", label: "Meat & fish", emoji: "🐟", tint: "bg-[#f7e9e6]" },
  { value: "pantry", label: "Pantry", emoji: "🫙", tint: "bg-[#f3eee2]" },
  { value: "household", label: "Household", emoji: "🧼", tint: "bg-[#eaf0f2]" },
  { value: "personal", label: "Personal care", emoji: "🧴", tint: "bg-[#f4eaf1]" },
  { value: "beverages", label: "Drinks", emoji: "🫖", tint: "bg-[#e9f1ec]" },
  { value: "other", label: "Other", emoji: "📦", tint: "bg-[#f1efe9]" },
];

export function shoppingCategoryMeta(category: ShoppingCategory) {
  return (
    SHOPPING_CATEGORIES.find((item) => item.value === category) ??
    SHOPPING_CATEGORIES[SHOPPING_CATEGORIES.length - 1]
  );
}

export const MEAL_TYPES: {
  value: MealType;
  label: string;
  short: string;
  emoji: string;
  time: string;
}[] = [
  { value: "breakfast", label: "Breakfast", short: "Breakfast", emoji: "☀️", time: "8:00" },
  { value: "lunch", label: "Lunch", short: "Lunch", emoji: "🌤️", time: "13:00" },
  { value: "dinner", label: "Dinner", short: "Dinner", emoji: "🌙", time: "20:00" },
  { value: "snacks", label: "Snacks", short: "Snacks", emoji: "🫖", time: "17:00" },
];

export function mealTypeMeta(type: MealType) {
  return MEAL_TYPES.find((item) => item.value === type) ?? MEAL_TYPES[0];
}

export const TRANSACTION_CATEGORIES: {
  value: TransactionCategory;
  label: string;
  emoji: string;
  color: string;
}[] = [
  { value: "food", label: "Food & dining", emoji: "🍲", color: "#cd6545" },
  { value: "bills", label: "Bills & utilities", emoji: "💡", color: "#c58c32" },
  { value: "travel", label: "Travel", emoji: "🚕", color: "#3b7f96" },
  { value: "shopping", label: "Shopping", emoji: "🛍️", color: "#8a6aa0" },
  { value: "functions", label: "Functions & gifting", emoji: "🎉", color: "#b45a72" },
  { value: "health", label: "Health", emoji: "🩺", color: "#4f8a72" },
  { value: "education", label: "Education", emoji: "📚", color: "#6c7d9a" },
  { value: "entertainment", label: "Entertainment", emoji: "🎬", color: "#a66d3f" },
  { value: "rent", label: "Rent & home", emoji: "🏠", color: "#6d8161" },
  { value: "other", label: "Other", emoji: "🧾", color: "#8a8578" },
];

export function transactionCategoryMeta(category: TransactionCategory) {
  return (
    TRANSACTION_CATEGORIES.find((item) => item.value === category) ??
    TRANSACTION_CATEGORIES[TRANSACTION_CATEGORIES.length - 1]
  );
}

export const EVENT_TYPES: {
  value: EventType;
  label: string;
  emoji: string;
  tint: string;
  text: string;
}[] = [
  { value: "birthday", label: "Birthday", emoji: "🎂", tint: "bg-[#f9e9df]", text: "text-[#a24e2f]" },
  { value: "anniversary", label: "Anniversary", emoji: "💞", tint: "bg-[#f4e8ee]", text: "text-[#8e4b67]" },
  { value: "wedding", label: "Wedding", emoji: "💍", tint: "bg-[#f5eed4]", text: "text-[#8a6420]" },
  { value: "function", label: "Function", emoji: "🪔", tint: "bg-[#f7edda]", text: "text-[#966426]" },
  { value: "trip", label: "Trip", emoji: "🧭", tint: "bg-[#e6eff2]", text: "text-[#2f6478]" },
  { value: "other", label: "Event", emoji: "✨", tint: "bg-[#ecebe5]", text: "text-[#5c5a50]" },
];

export function eventTypeMeta(type: EventType) {
  return EVENT_TYPES.find((item) => item.value === type) ?? EVENT_TYPES[EVENT_TYPES.length - 1];
}

export const GROUP_COLORS = [
  { value: "sage", label: "Sage", hex: "#6f9a7e", soft: "#e9f1e9", ink: "#315b43" },
  { value: "terracotta", label: "Clay", hex: "#cd6545", soft: "#f8e8df", ink: "#9d3e2b" },
  { value: "ochre", label: "Ochre", hex: "#c58c32", soft: "#f6efd4", ink: "#8a6420" },
  { value: "sky", label: "Sky", hex: "#3b7f96", soft: "#e4eef3", ink: "#2f6478" },
  { value: "plum", label: "Plum", hex: "#8a6aa0", soft: "#f0e7f1", ink: "#6b4a7e" },
  { value: "rose", label: "Rose", hex: "#b45a72", soft: "#f7e4e9", ink: "#8e4b67" },
] as const;

export function groupColorMeta(color: string) {
  return GROUP_COLORS.find((item) => item.value === color) ?? GROUP_COLORS[0];
}

export const GROUP_EMOJIS = ["🏡", "🌿", "🎒", "💫", "🧡", "🏔️", "🎉", "🐾", "🍋", "🌻"];

export const LIST_EMOJIS = ["🛒", "🧰", "🥬", "🎉", "🧳", "🏠", "💊", "🎁", "🐾", "📚"];

export const MEAL_EMOJIS = ["🍲", "🥘", "🍛", "🥗", "🍝", "🥞", "🍜", "🫓", "🍰", "☕"];

export const EVENT_EMOJIS = ["✨", "🎂", "💞", "💍", "🪔", "🧭", "🎉", "🌊", "🏔️", "🥂"];

export const MEMBER_ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};
