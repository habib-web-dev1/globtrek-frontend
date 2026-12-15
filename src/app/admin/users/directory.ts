export type Account = {
  _id: string;
  name: string;
  email: string;
  role: "USER" | "ADMIN";
  createdAt: string;
};
export const groups = ["ALL", "USER", "ADMIN"] as const;
export type Group = (typeof groups)[number];
export const initial = {
  search: "",
  role: "ALL" as Group,
  sort: "new",
  since: "",
  until: "",
};
export function filterAccounts(accounts: Account[], filters: typeof initial) {
  const { search, role, sort, since, until } = filters;
  const terms = search.trim().toLowerCase().split(/\s+/);
  const start = since ? Date.parse(since + "T00:00:00") : -Infinity;
  const end = until ? Date.parse(until + "T23:59:59.999") : Infinity;
  return accounts
    .filter((a) => {
      if (role !== "ALL" && a.role !== role) return false;
      const joined = Date.parse(a.createdAt);
      if ((since || until) && !(joined >= start && joined <= end)) return false;
      const text = [a.name, a.email, a._id].join(" ").toLowerCase();
      return terms.every((t) => text.includes(t));
    })
    .sort((a, b) => {
      if (sort === "az" || sort === "za")
        return (
          (a.name || "").localeCompare(b.name || "", undefined, {
            sensitivity: "base",
          }) * (sort === "az" ? 1 : -1)
        );
      return (
        (Date.parse(b.createdAt) - Date.parse(a.createdAt)) *
        (sort === "new" ? 1 : -1)
      );
    });
}
export function canRemove(a: Account, demo: boolean, current?: string) {
  return !demo && a.role === "USER" && !!a._id && a._id !== current;
}
export async function removeAccount(
  client: { delete: (url: string) => Promise<unknown> },
  a: Account,
  demo: boolean,
  current?: string,
) {
  if (!canRemove(a, demo, current)) throw Error("Protected account");
  await client.delete("/users/" + a._id);
}
