import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";

export function NotFoundPage() {
  return (
    <div className="page-frame flex min-h-screen items-center justify-center">
      <EmptyState
        icon={<Compass className="h-8 w-8" />}
        title="Route not found"
        description="The page you tried to open does not exist in the current trading workspace."
        action={
          <Link to="/dashboard">
            <Button>Return to dashboard</Button>
          </Link>
        }
      />
    </div>
  );
}
