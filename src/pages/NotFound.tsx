import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button, EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f5f9] px-4">
      <div className="w-full max-w-md">
        <EmptyState
          icon={<Compass className="h-7 w-7" />}
          title="Page not found (404)"
          description="The page you are looking for doesn’t exist or may have been moved."
          action={
            <Link to="/dashboard">
              <Button>Back to Dashboard</Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}
