"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { ModelDefinition } from "@/lib/model-schema"

interface ModelDataManagerProps {
  model: ModelDefinition
}

export default function ModelDataManager({ model }: ModelDataManagerProps) {
  const [records, setRecords] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [formData, setFormData] = useState<any>({})
  const [editingId, setEditingId] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    loadRecords()
  }, [model.id])

  const loadRecords = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase
        .from("model_data")
        .select("*")
        .eq("model_id", model.id)
        .order("created_at", { ascending: false })

      if (error) throw error
      setRecords(data || [])
    } catch (error) {
      console.error("Failed to load records:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddRecord = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const { error } = await supabase.from("model_data").insert({
        model_id: model.id,
        data: formData,
        user_id: user.id,
      })

      if (error) throw error
      setFormData({})
      loadRecords()
    } catch (error) {
      console.error("Failed to add record:", error)
    }
  }

  const handleDeleteRecord = async (recordId: string) => {
    if (!confirm("Delete this record?")) return

    try {
      const { error } = await supabase.from("model_data").delete().eq("id", recordId)

      if (error) throw error
      loadRecords()
    } catch (error) {
      console.error("Failed to delete record:", error)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add New Record</CardTitle>
          <CardDescription>Create a new {model.name} record</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {model.fields
            .filter((f) => f.name !== "id")
            .map((field) => (
              <div key={field.name}>
                <Label htmlFor={field.name}>{field.name}</Label>
                <Input
                  id={field.name}
                  type={field.type === "number" ? "number" : "text"}
                  placeholder={field.name}
                  value={formData[field.name] || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      [field.name]: e.target.value,
                    })
                  }
                />
              </div>
            ))}
          <Button onClick={handleAddRecord} className="w-full">
            Add Record
          </Button>
        </CardContent>
      </Card>

      <div>
        <h3 className="text-lg font-semibold mb-4">Records</h3>
        {isLoading ? (
          <p className="text-muted-foreground">Loading...</p>
        ) : records.length === 0 ? (
          <p className="text-muted-foreground">No records yet</p>
        ) : (
          <div className="space-y-2">
            {records.map((record) => (
              <Card key={record.id}>
                <CardContent className="pt-6 flex justify-between items-start">
                  <div>
                    <pre className="text-sm bg-muted p-2 rounded overflow-auto max-h-40">
                      {JSON.stringify(record.data, null, 2)}
                    </pre>
                  </div>
                  <Button variant="destructive" size="sm" onClick={() => handleDeleteRecord(record.id)}>
                    Delete
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
