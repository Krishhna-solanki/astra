import type { AdminArticle, AdminUser, Role } from "@/types/admin";

/**
 * Who can do what. The database enforces the same map (role_permissions() in
 * supabase/migrations) — keep both in step. The UI uses this to hide what a role can't do.
 */
export type Permission =
  | "articles.viewAll" // see every article, not just your own
  | "articles.editAll" // edit anyone's article
  | "articles.publish" // publish, request changes, reject
  | "articles.delete"
  | "media.manage"
  | "categories.manage"
  | "users.view"
  | "users.verify" // approve / reject reporter ID verification
  | "users.suspend"
  | "users.roles" // change roles
  | "payments.manage"
  | "activity.view"
  | "settings.manage" // card fee, GST, UPI id
  | "reporter.portal"; // own card and subscription

const grants: Record<Role, Permission[]> = {
  super_admin: [
    "articles.viewAll",
    "articles.editAll",
    "articles.publish",
    "articles.delete",
    "media.manage",
    "categories.manage",
    "users.view",
    "users.verify",
    "users.suspend",
    "users.roles",
    "payments.manage",
    "activity.view",
    "settings.manage",
  ],
  admin: [
    "articles.viewAll",
    "articles.editAll",
    "articles.publish",
    "articles.delete",
    "media.manage",
    "categories.manage",
    "users.view",
    "users.verify",
    "users.suspend",
    "activity.view",
  ],
  editor: ["articles.viewAll", "articles.editAll", "articles.publish", "media.manage"],
  reporter: ["reporter.portal"],
};

export function can(user: Pick<AdminUser, "role"> | null | undefined, permission: Permission) {
  return !!user && grants[user.role].includes(permission);
}

const rank: Record<Role, number> = { reporter: 0, editor: 1, admin: 2, super_admin: 3 };

/** Suspend / reactivate / verify another account. Never yourself; never a peer or senior (except Super Admin). */
export function canManageUser(actor: AdminUser | null | undefined, target: AdminUser) {
  if (!actor || actor.id === target.id) return false;
  if (!can(actor, "users.suspend") && !can(actor, "users.verify")) return false;
  if (actor.role === "super_admin") return true;
  return rank[actor.role] > rank[target.role];
}

/** Writing drafts needs an active account (ID approved, not suspended). */
export function canWriteNews(user: AdminUser | null | undefined) {
  return !!user && user.status === "active";
}

/** Sending a story for review also needs a valid (paid) reporter card. Staff publish directly. */
export function canSendNews(user: AdminUser | null | undefined) {
  return !!user && user.status === "active" && (can(user, "articles.publish") || cardValid(user));
}

/** Can this user open the editor for this article? */
export function canEditArticle(user: AdminUser | null | undefined, article: AdminArticle) {
  if (!user || user.status !== "active") return false;
  if (can(user, "articles.editAll")) return true;
  // Reporters edit only their own drafts and stories sent back to them.
  return (
    article.authorId === user.id && (article.status === "draft" || article.status === "changes_requested")
  );
}

export function canViewArticle(user: AdminUser | null | undefined, article: AdminArticle) {
  return !!user && (can(user, "articles.viewAll") || article.authorId === user.id);
}

/** Subscription is active right now (a stored "active" with a past date counts as expired). */
export function subscriptionActive(user: AdminUser, now = Date.now()) {
  const s = user.subscription;
  return s.status === "active" && !!s.validTill && Date.parse(s.validTill) > now;
}

/** The digital card is valid when it was issued (first payment), the account is active, ID approved and subscription paid. */
export function cardValid(user: AdminUser, now = Date.now()) {
  return !!user.cardNo && user.status === "active" && user.verification.status === "approved" && subscriptionActive(user, now);
}
