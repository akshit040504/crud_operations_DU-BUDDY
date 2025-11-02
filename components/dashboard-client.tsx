"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import ModelEditor from "@/components/model-editor"
import ModelDataManager from "@/components/model-data-manager"
import ModelList from "@/components/model-list"
import type { ModelDefinition } from "@/lib/model-schema"

interface User {
  id: string
  email: string
  role: "Admin" | "Manager" | "Viewer"
}

export default function DashboardClient({ user }: { user: User }) {
  const [models, setModels] = useState<ModelDefinition[]>([])
  const [selectedModel, setSelectedModel] = useState<ModelDefinition | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadModels()
  }, [])

  const loadModels = async () => {
    try {
      setIsLoading(true)
      const { data, error } = await supabase.from("models").select("*").order("created_at", { ascending: false })

      if (error) throw error

      setModels(
        (data || []).map((m: any) => ({
          id: m.id,
          name: m.name,
          tableName: m.table_name,
          fields: m.definition.fields || [],
          ownerField: m.definition.ownerField,
          rbac: m.definition.rbac || {},
          createdAt: m.created_at,
          updatedAt: m.updated_at,
        })),
      )
    } catch (error) {
      console.error("Failed to load models:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/")
  }

  const getAvailableTabs = () => {
    const tabs = ["browse"]
    if (user.role === "Admin") {
      tabs.push("editor")
      if (selectedModel) tabs.push("data")
    } else if (user.role === "Manager") {
      if (selectedModel) tabs.push("data")
    }
    return tabs
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <div className="flex items-center gap-4">
            <div className="text-sm">
              <p className="font-medium">{user.email}</p>
              <p className="text-muted-foreground text-xs">{user.role}</p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading models...</p>
          </div>
        ) : (
          <Tabs defaultValue="browse" className="w-full">
            <TabsList>
              <TabsTrigger value="browse">{user.role === "Admin" ? "Models" : "Browse Models"}</TabsTrigger>
              {user.role === "Admin" && <TabsTrigger value="editor">Create Model</TabsTrigger>}
              {selectedModel && (user.role === "Admin" || user.role === "Manager" || user.role === "Viewer") && (
                <TabsTrigger value="data">Data</TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="browse" className="space-y-4">
              <div className="space-y-2 mb-4">
                <h2 className="text-lg font-semibold">
                  {user.role === "Admin" ? "Manage Models" : "Available Models"}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {user.role === "Admin"
                    ? "Create and manage your data models"
                    : "Select a model to view and manage data"}
                </p>
              </div>
              <ModelList
                models={models}
                selectedModel={selectedModel}
                onSelect={setSelectedModel}
                onRefresh={loadModels}
              />
            </TabsContent>

            {user.role === "Admin" && (
              <TabsContent value="editor" className="space-y-4">
                <div className="space-y-2 mb-4">
                  <h2 className="text-lg font-semibold">Create New Model</h2>
                  <p className="text-sm text-muted-foreground">Define a new data model for your application</p>
                </div>
                <ModelEditor onModelSaved={loadModels} />
              </TabsContent>
            )}

            {selectedModel && (
              <TabsContent value="data" className="space-y-4">
                <div className="space-y-2 mb-4">
                  <h2 className="text-lg font-semibold">{selectedModel.name} Data</h2>
                  <p className="text-sm text-muted-foreground">
                    {user.role === "Admin"
                      ? "Full access to create, read, update, and delete records"
                      : user.role === "Manager"
                        ? "Manage records according to model permissions"
                        : "View records"}
                  </p>
                </div>
                <ModelDataManager model={selectedModel} />
              </TabsContent>
            )}
          </Tabs>
        )}
      </div>
    </div>
  )
}
