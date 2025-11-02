"use client"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import type { ModelDefinition } from "@/lib/model-schema"
import { useState } from "react"

interface ModelListProps {
  models: ModelDefinition[]
  selectedModel: ModelDefinition | null
  onSelect: (model: ModelDefinition) => void
  onRefresh: () => void
}

export default function ModelList({ models, selectedModel, onSelect, onRefresh }: ModelListProps) {
  const [isDeleting, setIsDeleting] = useState<string | null>(null)
  const supabase = createClient()

  const handleDelete = async (modelId: string) => {
    if (!confirm("Are you sure you want to delete this model?")) return

    try {
      setIsDeleting(modelId)
      const { error } = await supabase.from("models").delete().eq("id", modelId)

      if (error) throw error
      onRefresh()
      if (selectedModel?.id === modelId) onSelect(null as any)
    } catch (error) {
      console.error("Failed to delete model:", error)
    } finally {
      setIsDeleting(null)
    }
  }

  if (models.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6 text-center">
          <p className="text-muted-foreground">No models yet. Create one to get started!</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-semibold">Published Models</h2>
      {models.map((model) => (
        <Card
          key={model.id}
          className={`cursor-pointer transition-colors ${
            selectedModel?.id === model.id ? "border-primary bg-primary/5" : ""
          }`}
          onClick={() => onSelect(model)}
        >
          <CardHeader className="pb-3">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>{model.name}</CardTitle>
                <CardDescription>Table: {model.tableName}</CardDescription>
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDelete(model.id!)
                }}
                disabled={isDeleting === model.id}
              >
                {isDeleting === model.id ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              <span className="font-medium">{model.fields.length}</span> fields
            </p>
            <p className="text-xs text-muted-foreground">
              Created: {new Date(model.createdAt || "").toLocaleDateString()}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
