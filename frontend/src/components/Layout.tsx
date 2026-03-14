/**
 * Layout component
 * Main app layout with sidebar navigation and top header
 */

import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { LogOut, Sun, Moon, Bell, User } from 'lucide-react';

interface LayoutProps {
  title?: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: '📊' },
  { label: 'Projects', path: '/projects', icon: '📁' },
  { label: 'Activities', path: '/activities', icon: '📝' },
  { label: 'Code Work', path: '/code-activities', icon: '💻' },
  { label: 'Finances', path: '/finances', icon: '💰' },
  { label: 'Commits', path: '/commits', icon: '🔗' },
  { label: 'Analytics', path: '/analytics', icon: '📈' },
];

export function Layout({ title, children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const location = useLocation();

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    // Note: In production, would sync with system preference or save to localStorage
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    window.location.href = '/login';
  };

  return (
    <div className="app-container">
      {/* Top Header */}
      <header className="app-header">
        <div className="app-header-left">
          <button
            className="hamburger-btn"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
          >
            ☰
          </button>
          <div className="app-logo">
            <span>📊</span>
            <span className="logo-text">Activity Tracker</span>
          </div>
        </div>

        <div className="app-header-right">
          <button
            className="theme-toggle-btn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={isDarkMode ? 'Light mode' : 'Dark mode'}
          >
            {isDarkMode ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <button
            className="notification-btn"
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell size={18} />
          </button>

          <button
            className="user-menu-btn"
            aria-label="User menu"
            title="User menu"
          >
            <User size={18} />
          </button>
        </div>
      </header>

      {/* Left Sidebar */}
      <nav
        className={`app-sidebar ${!sidebarOpen ? 'app-sidebar-hidden' : ''}`}
      >
        <div className="sidebar-logo-section">
          <div className="app-logo">
            <span>📊</span>
            <span>Tracker</span>
          </div>
        </div>

        <ul className="sidebar-nav">
          {NAV_ITEMS.map((item) => (
            <li key={item.path}>
              <a
                href={item.path}
                className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
              >
                <span className="nav-item-icon">{item.icon}</span>
                <span className="nav-item-text">{item.label}</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="sidebar-bottom">
          <button
            className="nav-item"
            onClick={() => {}}
            title="Settings"
          >
            <span className="nav-item-icon">⚙️</span>
            <span className="nav-item-text">Settings</span>
          </button>

          <button
            className="nav-item"
            onClick={handleLogout}
            title="Logout"
          >
            <span className="nav-item-icon">
              <LogOut size={20} />
            </span>
            <span className="nav-item-text">Logout</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <main
        className={`app-main ${!sidebarOpen ? 'app-main-full' : ''}`}
      >
        <div className="app-content">
          {title && (
            <div className="page-header">
              <h1 className="page-title">{title}</h1>
            </div>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
