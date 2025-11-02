import { createClient } from "@/lib/supabase/server"
import { NextResponse, type NextRequest } from "next/server"
import { checkPermission } from "@/lib/rbac"

export async function GET(request: NextRequest, { params }: { params: { modelId: string; recordId: string } }) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data, error } = await supabase
      .from("model_data")
      .select("*")
      .eq("id", params.recordId)
      .eq("model_id", params.modelId)
      .single()

    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest, { params }: { params: { modelId: string; recordId: string } }) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()

    // Get model definition
    const { data: model, error: modelError } = await supabase
      .from("models")
      .select("*")
      .eq("id", params.modelId)
      .single()

    if (modelError || !model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 })
    }

    // Get existing record
    const { data: record, error: recordError } = await supabase
      .from("model_data")
      .select("*")
      .eq("id", params.recordId)
      .single()

    if (recordError || !record) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 })
    }

    // Check RBAC permission
    const { data: userProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    const userRole = userProfile?.role || "Viewer"
    const rbac = model.definition?.rbac || {}

    const isOwner = model.definition?.ownerField && record.data[model.definition.ownerField] === user.id

    if (!checkPermission(userRole, rbac, "update") && !isOwner) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    // Update record
    const { data: updatedRecord, error: updateError } = await supabase
      .from("model_data")
      .update({
        data: body,
        updated_at: new Date().toISOString(),
      })
      .eq("id", params.recordId)
      .select()

    if (updateError) throw updateError

    return NextResponse.json(updatedRecord?.[0])
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { modelId: string; recordId: string } }) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get model definition
    const { data: model, error: modelError } = await supabase
      .from("models")
      .select("*")
      .eq("id", params.modelId)
      .single()

    if (modelError || !model) {
      return NextResponse.json({ error: "Model not found" }, { status: 404 })
    }

    // Get existing record
    const { data: record, error: recordError } = await supabase
      .from("model_data")
      .select("*")
      .eq("id", params.recordId)
      .single()

    if (recordError || !record) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 })
    }

    // Check RBAC permission
    const { data: userProfile } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    const userRole = userProfile?.role || "Viewer"
    const rbac = model.definition?.rbac || {}

    const isOwner = model.definition?.ownerField && record.data[model.definition.ownerField] === user.id

    if (!checkPermission(userRole, rbac, "delete") && !isOwner) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 })
    }

    // Delete record
    const { error: deleteError } = await supabase.from("model_data").delete().eq("id", params.recordId)

    if (deleteError) throw deleteError

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    )
  }
}
