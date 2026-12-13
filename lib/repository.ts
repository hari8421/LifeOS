import type {
  ChecklistItem,
  GroupRole,
  ID,
  ListKind,
  MealType,
  ShoppingCategory,
  TransactionCategory,
  TransactionType,
  EventType,
  Workspace,
} from "./types";

export interface NewItemInput {
  listId: ID;
  name: string;
  category: ShoppingCategory;
  quantity?: string;
  unit?: string;
  notes?: string;
  assignedTo?: ID | null;
}

export interface NewListInput {
  groupId: ID;
  name: string;
  emoji: string;
  color: string;
  kind: ListKind;
}

export interface NewMealPlanInput {
  id?: ID;
  groupId: ID;
  date: string;
  mealType: MealType;
  title: string;
  emoji: string;
  ingredients: string[];
  notes?: string;
  templateId?: ID | null;
}

export interface NewMealTemplateInput {
  groupId: ID;
  name: string;
  emoji: string;
  defaultMealType: MealType;
  ingredients: string[];
}

export interface NewTransactionInput {
  groupId: ID;
  type: TransactionType;
  amount: number;
  category: TransactionCategory;
  description: string;
  date: string;
  paidBy: ID;
  splitAmong: ID[];
  eventId?: ID | null;
}

export interface NewEventInput {
  groupId: ID;
  title: string;
  type: EventType;
  date: string;
  endDate?: string | null;
  location?: string;
  description?: string;
  budget?: number | null;
  emoji: string;
}

export interface NewReminderInput {
  groupId: ID;
  title: string;
  body: string;
  scheduledAt: string;
}

export interface InviteInput {
  groupId: ID;
  email: string;
  role: GroupRole;
}

export interface InviteResult {
  token: string;
  email: string;
  workspace?: Workspace;
}

export interface AddMemberManualInput {
  groupId: ID;
  name: string;
  email: string;
  phone?: string;
  tempPassword: string;
  role: GroupRole;
}

export interface UpdateMemberRoleInput {
  memberId: ID;
  role: GroupRole;
}

export interface AddMemberManualResult {
  memberId: ID;
  userId: ID;
  groupId: ID;
  name: string;
  email: string;
  phone?: string | null;
  role: GroupRole;
  created: boolean;
  tempPassword?: string | null;
  mustChangePassword: boolean;
  workspace?: Workspace;
}

export interface ProfilePatch {
  name?: string;
  phone?: string | null;
  currency?: string;
  avatarUrl?: string | null;
}

export interface WorkspaceRepo {
  loadWorkspace(userId: ID, fallback: { email: string; name: string }): Promise<Workspace>;
  updateProfile(patch: ProfilePatch): Promise<Workspace | void>;
  createGroup(input: { name: string; emoji: string; color: string }): Promise<Workspace | void>;
  inviteMember(input: InviteInput): Promise<InviteResult>;
  addMemberManual(input: AddMemberManualInput): Promise<AddMemberManualResult>;
  updateMemberRole(input: UpdateMemberRoleInput): Promise<Workspace | void>;
  createList(input: NewListInput): Promise<Workspace | void>;
  deleteList(listId: ID): Promise<Workspace | void>;
  addItem(input: NewItemInput): Promise<Workspace | void>;
  toggleItem(input: { itemId: ID; checked: boolean; userId: ID }): Promise<Workspace | void>;
  deleteItem(itemId: ID): Promise<Workspace | void>;
  clearCompleted(listId: ID): Promise<Workspace | void>;
  saveMealPlan(input: NewMealPlanInput): Promise<Workspace | void>;
  deleteMealPlan(planId: ID): Promise<Workspace | void>;
  saveMealTemplate(input: NewMealTemplateInput): Promise<Workspace | void>;
  deleteMealTemplate(templateId: ID): Promise<Workspace | void>;
  sendIngredientsToShoppingList(input: {
    groupId: ID;
    ingredients: string[];
    listId?: ID;
  }): Promise<{ workspace?: Workspace; added: number; listId?: ID }>;
  saveTransaction(input: NewTransactionInput): Promise<Workspace | void>;
  deleteTransaction(transactionId: ID): Promise<Workspace | void>;
  setBudget(input: { groupId: ID; month: string; amount: number }): Promise<Workspace | void>;
  saveEvent(input: NewEventInput): Promise<Workspace | void>;
  deleteEvent(eventId: ID): Promise<Workspace | void>;
  addChecklistItem(input: { eventId: ID; title: string }): Promise<Workspace | void>;
  toggleChecklistItem(input: { itemId: ID; done: boolean }): Promise<Workspace | void>;
  deleteChecklistItem(itemId: ID): Promise<Workspace | void>;
  createReminder(input: NewReminderInput): Promise<Workspace | void>;
  deleteReminder(reminderId: ID): Promise<Workspace | void>;
  resetDemo?(): Workspace;
}

export function cleanIngredientList(ingredients: string[]) {
  const unique = new Map<string, string>();
  ingredients.forEach((ingredient) => {
    const name = ingredient.trim();
    if (name) unique.set(name.toLowerCase(), name);
  });
  return Array.from(unique.values());
}

export function guessShoppingCategory(name: string): ShoppingCategory {
  const value = name.toLowerCase();
  if (/(milk|paneer|curd|yogurt|egg|cheese|butter|ghee|cream)/.test(value)) return "dairy";
  if (/(tomato|onion|potato|garlic|ginger|chilli|chili|coriander|spinach|banana|apple|lemon|fruit|vegetable|lettuce|cucumber|capsicum|marigold)/.test(value)) return "produce";
  if (/(bread|bun|pav|bakery|cake)/.test(value)) return "bakery";
  if (/(chicken|mutton|fish|prawn)/.test(value)) return "meat";
  if (/(rice|atta|flour|dal|rajma|chickpea|oats|pasta|oil|masala|spice|salt|sugar|tea|coffee|honey|peanut|dry fruit)/.test(value)) return "pantry";
  if (/(soap|detergent|clean|tissue|dish|foil|garbage)/.test(value)) return "household";
  if (/(shampoo|tooth|sunscreen|lotion|personal)/.test(value)) return "personal";
  if (/(water|juice|soda|beer|wine|cold brew)/.test(value)) return "beverages";
  return "other";
}

export type RepoChecklistItem = ChecklistItem;
