import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center p-6">
      <div className="text-center space-y-6">
        <h1 className="text-4xl font-bold">Auto-Generated CRUD + RBAC Platform</h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          Define data models from a web UI and automatically generate REST APIs with role-based access control.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/auth/login">
            <Button>Login</Button>
          </Link>
          <Link href="/auth/sign-up">
            <Button variant="outline">Sign Up</Button>
          </Link>
        </div>
      </div>
    </div>
  )
}
