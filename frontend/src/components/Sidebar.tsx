/**
 * Sidebar navigation component
 */

import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  BarChart3,
  Briefcase,
  Code2,
  CreditCard,
  GitBranch,
  Home,
  LogOut,
  Settings,
  Activity,
} from 'lucide-react';

export function Sidebar() {
  const location = useLocation();
  const { user, logout } = useAuth();

  const navItems = [
    { label: 'Dashboard', icon: Home, href: '/' },
    { label: 'Projects', icon: Briefcase, href: '/projects' },
    { label: 'Activities', icon: Activity, href: '/activities' },
    { label: 'Code Activities', icon: Code2, href: '/code-activities' },
    { label: 'Finances', icon: CreditCard, href: '/finances' },
    { label: 'Commits', icon: GitBranch, href: '/commits' },
    { label: 'Analytics', icon: BarChart3, href: '/analytics' },
    { label: 'Settings', icon: Settings, href: '/settings' },
  ];

  const isActive = (href: string) => {
    return location.pathname === href;
  };

  return (
    <aside className="w-64 bg-gray-900 text-white h-screen fixed left-0 top-0 overflow-y-auto flex flex-col">
      {/* Header */}
      <div className="px-6 py-8 border-b border-gray-800">
        <h1 className="text-2xl font-bold">Activity Tracker</h1>
        <p className="text-gray-400 text-sm mt-1">{user?.email}</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              to={item.href}
              className={`flex items-center space-x-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800'
              }`}
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-4 py-6 border-t border-gray-800">
        <button
          onClick={logout}
          className="flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-gray-300 hover:bg-gray-800 transition-colors"
        >
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
