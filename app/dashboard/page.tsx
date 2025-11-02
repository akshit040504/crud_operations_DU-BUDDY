import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import DashboardClient from "@/components/dashboard-client"

export default async function DashboardPage() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/auth/login")
  }

  // Instead of using .select() which triggers RLS, we use a direct API call
  let role = "Viewer"
  try {
    const { data, error } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    if (error) {
      console.error("[v0] Failed to fetch profile role:", error)
    } else if (data) {
      role = data.role || "Viewer"
    }
  } catch (error) {
    console.error("[v0] Unexpected error fetching profile:", error)
  }

  return (
    <DashboardClient
      user={{
        id: user.id,
        email: user.email || "",
        role: role as "Admin" | "Manager" | "Viewer",
      }}
    />
  )
}
