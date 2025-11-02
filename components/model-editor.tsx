"use client"

import type React from "react"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { type Field, type ModelDefinition, validateModelDefinition } from "@/lib/model-schema"

interface ModelEditorProps {
  onModelSaved: () => void
}

export default function ModelEditor({ onModelSaved }: ModelEditorProps) {
  const [name, setName] = useState("")
  const [tableName, setTableName] = useState("")
  const [fields, setFields] = useState<Field[]>([{ name: "id", type: "string", required: true }])
  const [ownerField, setOwnerField] = useState("")
  const [rbac, setRbac] = useState({
    Admin: "all",
    Manager: ["create", "read", "update"],
    Viewer: ["read"],
  })
  const [error, setError] = useState<string>("")
  const [isLoading, setIsLoading] = useState(false)
  const supabase = createClient()

  const handleAddField = () => {
    setFields([...fields, { name: "", type: "string", required: false }])
  }

  const handleUpdateField = (index: number, key: keyof Field, value: any) => {
    const newFields = [...fields]
    newFields[index] = { ...newFields[index], [key]: value }
    setFields(newFields)
  }

  const handleRemoveField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index))
  }

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    const model: ModelDefinition = {
      name,
      tableName: tableName || name.toLowerCase() + "s",
      fields,
      ownerField: ownerField || undefined,
      rbac,
    }

    const validationErrors = validateModelDefinition(model)
    if (validationErrors.length > 0) {
      setError(validationErrors.join("; "))
      return
    }

    try {
      setIsLoading(true)

      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const { error: dbError } = await supabase.from("models").insert({
        name: model.name,
        table_name: model.tableName,
        definition: {
          fields: model.fields,
          ownerField: model.ownerField,
          rbac: model.rbac,
        },
        owner_id: user.id,
      })

      if (dbError) throw dbError

      // Reset form
      setName("")
      setTableName("")
      setFields([{ name: "id", type: "string", required: true }])
      setOwnerField("")

      onModelSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to publish model")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Model</CardTitle>
        <CardDescription>Define a model with fields and RBAC permissions</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handlePublish} className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Model Name *</Label>
              <Input
                id="name"
                placeholder="e.g., Product"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="tableName">Table Name</Label>
              <Input
                id="tableName"
                placeholder={`${name.toLowerCase()}s`}
                value={tableName}
                onChange={(e) => setTableName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="ownerField">Owner Field (optional)</Label>
            <Input
              id="ownerField"
              placeholder="e.g., userId"
              value={ownerField}
              onChange={(e) => setOwnerField(e.target.value)}
            />
            <p className="text-xs text-muted-foreground mt-1">Field used to track record ownership for RBAC</p>
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <Label>Fields</Label>
              <Button type="button" variant="outline" size="sm" onClick={handleAddField}>
                Add Field
              </Button>
            </div>

            {fields.map((field, idx) => (
              <div key={idx} className="border rounded-lg p-4 space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <Input
                    placeholder="Field name"
                    value={field.name}
                    onChange={(e) => handleUpdateField(idx, "name", e.target.value)}
                  />
                  <Select value={field.type} onValueChange={(value: any) => handleUpdateField(idx, "type", value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="string">String</SelectItem>
                      <SelectItem value="number">Number</SelectItem>
                      <SelectItem value="boolean">Boolean</SelectItem>
                      <SelectItem value="date">Date</SelectItem>
                      <SelectItem value="email">Email</SelectItem>
                      <SelectItem value="text">Text</SelectItem>
                    </SelectContent>
                  </Select>
                  {idx > 0 && (
                    <Button type="button" variant="ghost" onClick={() => handleRemoveField(idx)}>
                      Remove
                    </Button>
                  )}
                </div>

                <div className="flex gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => handleUpdateField(idx, "required", e.target.checked)}
                    />
                    Required
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={field.unique || false}
                      onChange={(e) => handleUpdateField(idx, "unique", e.target.checked)}
                    />
                    Unique
                  </label>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <Label>RBAC Permissions</Label>
            <div className="space-y-2 text-sm">
              <p className="font-medium">Admin: All permissions</p>
              <div className="flex gap-2 flex-wrap">
                {["Manager", "Viewer"].map((role) => (
                  <div key={role} className="border rounded p-2">
                    <p className="font-medium text-xs mb-1">{role}</p>
                    <div className="flex flex-col gap-1">
                      {(["create", "read", "update", "delete"] as const).map((perm) => (
                        <label key={perm} className="flex items-center gap-1 text-xs">
                          <input
                            type="checkbox"
                            checked={
                              Array.isArray(rbac[role as keyof typeof rbac])
                                ? (rbac[role as keyof typeof rbac] as string[]).includes(perm)
                                : false
                            }
                            onChange={(e) => {
                              const currentPerms = rbac[role as keyof typeof rbac]
                              const permsArray = Array.isArray(currentPerms) ? [...currentPerms] : []
                              if (e.target.checked) {
                                permsArray.push(perm)
                              } else {
                                permsArray.splice(permsArray.indexOf(perm), 1)
                              }
                              setRbac({
                                ...rbac,
                                [role]: permsArray,
                              })
                            }}
                          />
                          {perm}
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? "Publishing..." : "Publish Model"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
