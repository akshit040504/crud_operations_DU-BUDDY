import { validateModelDefinition, type ModelDefinition } from "@/lib/model-schema"

describe("Model Schema Validation", () => {
  const validModel: ModelDefinition = {
    name: "Product",
    tableName: "products",
    fields: [
      { name: "id", type: "string", required: true },
      { name: "name", type: "string", required: true },
      { name: "price", type: "number", required: true },
    ],
    rbac: {
      Admin: "all",
      Manager: ["create", "read", "update"],
      Viewer: ["read"],
    },
  }

  test("should validate a correct model", () => {
    const errors = validateModelDefinition(validModel)
    expect(errors).toHaveLength(0)
  })

  test("should reject model without name", () => {
    const invalidModel = { ...validModel, name: "" }
    const errors = validateModelDefinition(invalidModel)
    expect(errors).toContain("Model name is required")
  })

  test("should reject model without fields", () => {
    const invalidModel = { ...validModel, fields: [] }
    const errors = validateModelDefinition(invalidModel)
    expect(errors).toContain("At least one field is required")
  })

  test("should reject model with unnamed fields", () => {
    const invalidModel = {
      ...validModel,
      fields: [
        { name: "", type: "string", required: true },
        { name: "name", type: "string", required: true },
      ],
    }
    const errors = validateModelDefinition(invalidModel)
    expect(errors.some((e) => e.includes("name is required"))).toBe(true)
  })

  test("should allow optional tableName", () => {
    const model = { ...validModel, tableName: "" }
    const errors = validateModelDefinition(model)
    expect(errors).toHaveLength(0)
  })
})
