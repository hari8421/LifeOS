export type ID = string;

export type GroupRole = "owner" | "admin" | "member";
export type MemberStatus = "active" | "invited";

export type ShoppingCategory =
  | "produce"
  | "dairy"
  | "bakery"
  | "meat"
  | "pantry"
  | "household"
  | "personal"
  | "beverages"
  | "other";

export type ListKind = "shopping" | "todo";
export type MealType = "breakfast" | "lunch" | "dinner" | "snacks";
export type TransactionType = "income" | "expense";
export type TransactionCategory =
  | "food"
  | "bills"
  | "travel"
  | "shopping"
  | "functions"
  | "health"
  | "education"
  | "entertainment"
  | "rent"
  | "other";
export type SplitType = "equal" | "custom" | "none";
export type EventType =
  | "birthday"
  | "anniversary"
  | "wedding"
  | "function"
  | "trip"
  | "other";

export interface Profile {
  id: ID;
  email: string;
  name: string;
  phone?: string | null;
  avatarUrl?: string | null;
  currency: string;
  locale: string;
  mustChangePassword?: boolean;
}

export interface Group {
  id: ID;
  name: string;
  description?: string | null;
  emoji: string;
  color: string;
  currency: string;
  isPersonal: boolean;
  ownerId: ID;
  createdAt: string;
}

export interface GroupMember {
  id: ID;
  groupId: ID;
  userId: ID | null;
  name: string;
  email: string;
  phone?: string | null;
  role: GroupRole;
  status: MemberStatus;
  inviteToken?: string;
  avatarUrl?: string | null;
}

export interface ShoppingList {
  id: ID;
  groupId: ID;
  name: string;
  emoji: string;
  color: string;
  kind: ListKind;
  isArchived: boolean;
  createdBy: ID;
  createdAt: string;
}

export interface ShoppingItem {
  id: ID;
  listId: ID;
  name: string;
  category: ShoppingCategory;
  quantity?: string | null;
  unit?: string | null;
  notes?: string | null;
  checked: boolean;
  checkedBy?: ID | null;
  checkedAt?: string | null;
  assignedTo?: ID | null;
  createdBy: ID;
  sortOrder: number;
  createdAt: string;
}

export interface MealTemplate {
  id: ID;
  groupId: ID;
  name: string;
  emoji: string;
  defaultMealType: MealType;
  ingredients: string[];
  notes?: string | null;
  createdBy: ID;
}

export interface MealPlan {
  id: ID;
  groupId: ID;
  date: string;
  mealType: MealType;
  title: string;
  emoji: string;
  templateId?: ID | null;
  ingredients: string[];
  notes?: string | null;
  createdBy: ID;
}

export interface Budget {
  id: ID;
  groupId: ID;
  month: string;
  amount: number;
  createdBy: ID;
}

export interface SplitEntry {
  userId: ID;
  amount: number;
  settled: boolean;
}

export interface Transaction {
  id: ID;
  groupId: ID;
  type: TransactionType;
  amount: number;
  currency: string;
  category: TransactionCategory;
  description: string;
  date: string;
  paidBy: ID;
  splitType: SplitType;
  splitAmong: SplitEntry[];
  eventId?: ID | null;
  notes?: string | null;
  createdBy: ID;
  createdAt: string;
}

export interface LifeEvent {
  id: ID;
  groupId: ID;
  title: string;
  type: EventType;
  date: string;
  endDate?: string | null;
  location?: string | null;
  description?: string | null;
  budget?: number | null;
  emoji: string;
  createdBy: ID;
}

export interface ChecklistItem {
  id: ID;
  eventId: ID;
  title: string;
  done: boolean;
  assignedTo?: ID | null;
  dueDate?: string | null;
  sortOrder: number;
}

export interface SharedReminder {
  id: ID;
  groupId: ID;
  title: string;
  body: string;
  scheduledAt: string;
  createdBy: ID;
  createdAt: string;
}

export interface Workspace {
  profile: Profile;
  groups: Group[];
  members: GroupMember[];
  lists: ShoppingList[];
  items: ShoppingItem[];
  mealPlans: MealPlan[];
  mealTemplates: MealTemplate[];
  budgets: Budget[];
  transactions: Transaction[];
  events: LifeEvent[];
  checklist: ChecklistItem[];
  reminders: SharedReminder[];
}

export type Scope =
  | { type: "all" }
  | { type: "personal" }
  | { type: "group"; groupId: ID };

export interface AuthUser {
  id: ID;
  email: string;
  name: string;
  avatarUrl?: string | null;
}
