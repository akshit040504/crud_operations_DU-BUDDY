export type Role = "Admin" | "Manager" | "Viewer"
export type Permission = "create" | "read" | "update" | "delete"

export interface RBACConfig {
  [role: string]: Permission[] | "all"
}

export function checkPermission(userRole: Role, rbacConfig: RBACConfig, permission: Permission): boolean {
  const rolePerms = rbacConfig[userRole]
  if (!rolePerms) return false
  if (rolePerms === "all") return true
  return rolePerms.includes(permission)
}

export function canPerformAction(userRole: Role, rbacConfig: RBACConfig, action: Permission, isOwner = false): boolean {
  if (userRole === "Admin") return true
  return checkPermission(userRole, rbacConfig, action) || isOwner
}
