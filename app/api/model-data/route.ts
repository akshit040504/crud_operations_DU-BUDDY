import { createClient } from "@/lib/supabase/server"
import { NextResponse, type NextRequest } from "next/server"
import { checkPermission } from "@/lib/rbac"

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { modelId, data } = body

    // Get model definition
    const { data: model, error: modelError } = await supabase.from("models").select("*").eq("id", modelId).single()

    if (modelError || !model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 })
    }

    // Check RBAC permission
    const { data: userProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    const userRole = userProfile?.role || "Viewer"
    const rbac = model.definition?.rbac || {}

    if (!checkPermission(userRole, rbac, "create")) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    // Insert record
    const { data: record, error: insertError } = await supabase
      .from("model_data")
      .insert({
        model_id: modelId,
        data,
        user_id: user.id,
      })
      .select()

    if (insertError) throw insertError

    return NextResponse.json(record?.[0], { status: 201 })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
