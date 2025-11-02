import { checkPermission, canPerformAction, type RBACConfig } from "@/lib/rbac"

describe("RBAC Permission System", () => {
  const rbacConfig: RBACConfig = {
    Admin: "all",
    Manager: ["create", "read", "update"],
    Viewer: ["read"],
  }

  describe("checkPermission", () => {
    test("Admin should have all permissions", () => {
      expect(checkPermission("Admin", rbacConfig, "create")).toBe(true)
      expect(checkPermission("Admin", rbacConfig, "read")).toBe(true)
      expect(checkPermission("Admin", rbacConfig, "update")).toBe(true)
      expect(checkPermission("Admin", rbacConfig, "delete")).toBe(true)
    })

    test("Manager should have specific permissions", () => {
      expect(checkPermission("Manager", rbacConfig, "create")).toBe(true)
      expect(checkPermission("Manager", rbacConfig, "read")).toBe(true)
      expect(checkPermission("Manager", rbacConfig, "update")).toBe(true)
      expect(checkPermission("Manager", rbacConfig, "delete")).toBe(false)
    })

    test("Viewer should only have read permission", () => {
      expect(checkPermission("Viewer", rbacConfig, "read")).toBe(true)
      expect(checkPermission("Viewer", rbacConfig, "create")).toBe(false)
      expect(checkPermission("Viewer", rbacConfig, "update")).toBe(false)
      expect(checkPermission("Viewer", rbacConfig, "delete")).toBe(false)
    })
  })

  describe("canPerformAction", () => {
    test("Admin should always be allowed", () => {
      expect(canPerformAction("Admin", rbacConfig, "delete")).toBe(true)
    })

    test("Owner should be allowed to update/delete their own records", () => {
      expect(canPerformAction("Viewer", rbacConfig, "delete", true)).toBe(true)
      expect(canPerformAction("Manager", rbacConfig, "delete", true)).toBe(true)
    })

    test("Non-owner Viewer should not be allowed to delete", () => {
      expect(canPerformAction("Viewer", rbacConfig, "delete", false)).toBe(false)
    })
  })
})
