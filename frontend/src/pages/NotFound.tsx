/**
 * Not Found page
 * Shown for 404 routes
 */

import { Link } from 'react-router-dom';
import { Button } from '../components/Button';

export function NotFound() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center p-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-white mb-4">404</h1>
        <p className="text-2xl text-white mb-8">Page not found</p>
        <p className="text-white mb-8 opacity-90">
          The page you're looking for doesn't exist.
        </p>
        <Link to="/">
          <Button variant="primary" size="lg">
            Go back home
          </Button>
        </Link>
      </div>
    </div>
  );
}
