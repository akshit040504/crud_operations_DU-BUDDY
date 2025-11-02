export interface Field {
  name: string
  type: "string" | "number" | "boolean" | "date" | "email" | "text"
  required: boolean
  default?: string | number | boolean
  unique?: boolean
  relation?: {
    modelId: string
    field: string
  }
}

export interface ModelDefinition {
  id?: string
  name: string
  tableName: string
  fields: Field[]
  ownerField?: string
  rbac: { [role: string]: string[] | "all" }
  createdAt?: string
  updatedAt?: string
}

export function validateModelDefinition(model: ModelDefinition): string[] {
  const errors: string[] = []

  if (!model.name || model.name.trim() === "") {
    errors.push("Model name is required")
  }

  if (!model.tableName || model.tableName.trim() === "") {
    errors.push("Table name is required")
  }

  if (!model.fields || model.fields.length === 0) {
    errors.push("At least one field is required")
  }

  model.fields.forEach((field, idx) => {
    if (!field.name || field.name.trim() === "") {
      errors.push(`Field ${idx + 1}: name is required`)
    }
    if (!field.type) {
      errors.push(`Field ${idx + 1}: type is required`)
    }
  })

  return errors
}
