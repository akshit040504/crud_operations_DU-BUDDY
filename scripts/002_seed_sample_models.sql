-- Insert sample models for testing

-- First, get an admin user ID (you'll need to replace this with an actual user ID from your auth.users table)
-- For now, we'll create a function that can be called after signup

-- Sample 1: Product Model
INSERT INTO public.models (name, table_name, definition, owner_id)
SELECT 
  'Product',
  'products',
  jsonb_build_object(
    'fields', jsonb_build_array(
      jsonb_build_object('name', 'id', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'name', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'description', 'type', 'text', 'required', false),
      jsonb_build_object('name', 'price', 'type', 'number', 'required', true),
      jsonb_build_object('name', 'stock', 'type', 'number', 'required', true, 'default', 0),
      jsonb_build_object('name', 'isActive', 'type', 'boolean', 'required', true, 'default', true),
      jsonb_build_object('name', 'ownerId', 'type', 'string', 'required', true)
    ),
    'ownerField', 'ownerId',
    'rbac', jsonb_build_object(
      'Admin', 'all',
      'Manager', jsonb_build_array('create', 'read', 'update'),
      'Viewer', jsonb_build_array('read')
    )
  ),
  (SELECT id FROM auth.users LIMIT 1)
WHERE EXISTS (SELECT 1 FROM auth.users)
ON CONFLICT DO NOTHING;

-- Sample 2: Employee Model
INSERT INTO public.models (name, table_name, definition, owner_id)
SELECT 
  'Employee',
  'employees',
  jsonb_build_object(
    'fields', jsonb_build_array(
      jsonb_build_object('name', 'id', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'firstName', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'lastName', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'email', 'type', 'email', 'required', true, 'unique', true),
      jsonb_build_object('name', 'department', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'salary', 'type', 'number', 'required', true),
      jsonb_build_object('name', 'startDate', 'type', 'date', 'required', true),
      jsonb_build_object('name', 'managerId', 'type', 'string', 'required', false)
    ),
    'rbac', jsonb_build_object(
      'Admin', 'all',
      'Manager', jsonb_build_array('create', 'read', 'update'),
      'Viewer', jsonb_build_array('read')
    )
  ),
  (SELECT id FROM auth.users LIMIT 1)
WHERE EXISTS (SELECT 1 FROM auth.users)
ON CONFLICT DO NOTHING;

-- Sample 3: Task Model
INSERT INTO public.models (name, table_name, definition, owner_id)
SELECT 
  'Task',
  'tasks',
  jsonb_build_object(
    'fields', jsonb_build_array(
      jsonb_build_object('name', 'id', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'title', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'description', 'type', 'text', 'required', false),
      jsonb_build_object('name', 'status', 'type', 'string', 'required', true, 'default', 'pending'),
      jsonb_build_object('name', 'priority', 'type', 'string', 'required', true, 'default', 'medium'),
      jsonb_build_object('name', 'assigneeId', 'type', 'string', 'required', true),
      jsonb_build_object('name', 'dueDate', 'type', 'date', 'required', false)
    ),
    'ownerField', 'assigneeId',
    'rbac', jsonb_build_object(
      'Admin', 'all',
      'Manager', jsonb_build_array('create', 'read', 'update', 'delete'),
      'Viewer', jsonb_build_array('read')
    )
  ),
  (SELECT id FROM auth.users LIMIT 1)
WHERE EXISTS (SELECT 1 FROM auth.users)
ON CONFLICT DO NOTHING;
