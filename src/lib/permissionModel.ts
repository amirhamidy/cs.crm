import {
  ACCESS_SECTIONS,
  ALL_RESOURCE_KEYS,
  ITEM_BY_RESOURCE,
  itemActions,
  type AccessItem,
  type AccessSection,
} from "@/config/accessSections";
import {
  PERM_ACTIONS,
  type PermAction,
  type Role,
  type RolePayload,
  type ResourcePermissions,
} from "@/types/roles";

/** وضعیت ماتریس: برای هر resource چهار بولی. */
export type PermState = Record<string, ResourcePermissions>;

const blank = (): ResourcePermissions => ({
  view: false,
  create: false,
  edit: false,
  delete: false,
});

export function emptyState(): PermState {
  return Object.fromEntries(ALL_RESOURCE_KEYS.map((k) => [k, blank()]));
}

export function cloneState(state: PermState): PermState {
  return Object.fromEntries(
    Object.entries(state).map(([k, v]) => [k, { ...v }]),
  );
}

export function stateFromRole(role: Pick<Role, "permissions"> | null): PermState {
  const state = emptyState();
  for (const row of role?.permissions ?? []) {
    if (!state[row.resource]) continue; // کلیدی که در پنل نقشه ندارد
    state[row.resource] = {
      view: !!row.can_view,
      create: !!row.can_create,
      edit: !!row.can_edit,
      delete: !!row.can_delete,
    };
  }
  return state;
}

/**
 * مجوزهای کلیدهایی که فرانت نمی‌شناسد (مثلاً بخشی که بک‌اند بعداً اضافه کرده)
 * باید هنگام ذخیره حفظ شوند، چون PATCH کل مجوزها را جایگزین می‌کند.
 */
export function unknownRows(role: Pick<Role, "permissions"> | null) {
  return (role?.permissions ?? []).filter((r) => !ITEM_BY_RESOURCE[r.resource]);
}

export function toPayloadRows(
  state: PermState,
  keep: ReturnType<typeof unknownRows> = [],
): NonNullable<RolePayload["permissions"]> {
  const rows = ALL_RESOURCE_KEYS.filter((k) => PERM_ACTIONS.some((a) => state[k]?.[a])).map(
    (k) => ({
      resource: k,
      can_view: state[k].view || state[k].create || state[k].edit || state[k].delete,
      can_create: state[k].create,
      can_edit: state[k].edit,
      can_delete: state[k].delete,
    }),
  );
  const extra = keep.map((r) => ({
    resource: r.resource,
    can_view: r.can_view,
    can_create: r.can_create,
    can_edit: r.can_edit,
    can_delete: r.can_delete,
  }));
  return [...rows, ...extra];
}

/** ایجاد/ویرایش/حذف بدون مشاهده بی‌معنی است (بک‌اند هم همین را اعمال می‌کند). */
export function setAction(
  state: PermState,
  resource: string,
  action: PermAction,
  value: boolean,
): PermState {
  const next = cloneState(state);
  const row = next[resource] ?? blank();
  if (action === "view") {
    row.view = value;
    if (!value) {
      row.create = false;
      row.edit = false;
      row.delete = false;
    }
  } else {
    row[action] = value;
    if (value) row.view = true;
  }
  next[resource] = row;
  return next;
}

/** یک عمل را برای چند آیتم یکجا تنظیم می‌کند (فقط آیتم‌هایی که آن عمل را دارند). */
export function setActionForItems(
  state: PermState,
  items: AccessItem[],
  action: PermAction,
  value: boolean,
): PermState {
  let next = state;
  for (const item of items) {
    if (!itemActions(item).includes(action)) continue;
    next = setAction(next, item.resource, action, value);
  }
  return next;
}

/** همه‌ی عمل‌های در دسترس یک آیتم را یکجا تنظیم می‌کند. */
export function setAllForItem(state: PermState, item: AccessItem, value: boolean): PermState {
  let next = state;
  for (const action of itemActions(item)) {
    next = setAction(next, item.resource, action, value);
  }
  return next;
}

export function setAllForItems(state: PermState, items: AccessItem[], value: boolean): PermState {
  return items.reduce((acc, item) => setAllForItem(acc, item, value), state);
}

export type Coverage = "none" | "some" | "all";

export function coverage(on: number, total: number): Coverage {
  if (total === 0 || on === 0) return "none";
  return on === total ? "all" : "some";
}

export interface ActionSummary {
  on: number;
  total: number;
  coverage: Coverage;
}

export function sectionSummary(
  section: AccessSection,
  state: PermState,
): Record<PermAction, ActionSummary> {
  const out = {} as Record<PermAction, ActionSummary>;
  for (const action of PERM_ACTIONS) {
    const items = section.items.filter((i) => itemActions(i).includes(action));
    const on = items.filter((i) => state[i.resource]?.[action]).length;
    out[action] = { on, total: items.length, coverage: coverage(on, items.length) };
  }
  return out;
}

export function sectionHasAny(section: AccessSection, state: PermState): boolean {
  return section.items.some((i) => PERM_ACTIONS.some((a) => state[i.resource]?.[a]));
}

export function sectionCoverage(section: AccessSection, state: PermState): Coverage {
  let on = 0;
  let total = 0;
  for (const item of section.items) {
    for (const action of itemActions(item)) {
      total += 1;
      if (state[item.resource]?.[action]) on += 1;
    }
  }
  return coverage(on, total);
}

/** وابستگی‌هایی که بخش فعال است ولی مشاهده‌شان خاموش است. */
export function missingNeeds(section: AccessSection, state: PermState): string[] {
  if (!sectionHasAny(section, state)) return [];
  return (section.needs ?? [])
    .map((n) => n.resource)
    .filter((r) => !state[r]?.view);
}

export function allMissingNeeds(state: PermState): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const section of ACCESS_SECTIONS) {
    const miss = missingNeeds(section, state);
    if (miss.length) out.set(section.id, miss);
  }
  return out;
}

export function grantView(state: PermState, resources: string[]): PermState {
  return resources.reduce((acc, r) => setAction(acc, r, "view", true), state);
}

export function totals(state: PermState): Record<PermAction, number> & { sections: number } {
  const out = { view: 0, create: 0, edit: 0, delete: 0, sections: 0 };
  for (const key of ALL_RESOURCE_KEYS) {
    for (const a of PERM_ACTIONS) if (state[key]?.[a]) out[a] += 1;
  }
  out.sections = ACCESS_SECTIONS.filter((s) => sectionHasAny(s, state)).length;
  return out;
}

export function sameState(a: PermState, b: PermState): boolean {
  return ALL_RESOURCE_KEYS.every((k) =>
    PERM_ACTIONS.every((act) => !!a[k]?.[act] === !!b[k]?.[act]),
  );
}

/** تعداد تفاوت‌ها (برای نوار «تغییرات ذخیره‌نشده»). */
export function diffCount(a: PermState, b: PermState): number {
  let n = 0;
  for (const k of ALL_RESOURCE_KEYS) {
    for (const act of PERM_ACTIONS) if (!!a[k]?.[act] !== !!b[k]?.[act]) n += 1;
  }
  return n;
}

/** نام بخش‌های سایدبار که نقش در آن‌ها مشاهده دارد (برای کارت نقش). */
export function visibleSectionTitles(permissions: Role["permissions"]): string[] {
  const state = stateFromRole({ permissions });
  return ACCESS_SECTIONS.filter((s) => s.items.some((i) => state[i.resource]?.view)).map(
    (s) => s.title,
  );
}
