import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { auth } from './auth';
import {
  LayoutDashboard,
  Users,
  Package,
  FileText,
  LogOut,
  Shield,
  Menu,
  X,
  Boxes
} from 'lucide-react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const user = auth.getUser();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    auth.clearSession();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Customers & CRM', path: '/customers', icon: Users },
    { label: 'Inventory & Stock', path: '/products', icon: Package },
    { label: 'Sales Challans', path: '/challans', icon: FileText },
  ];

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'MANAGER': return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'SALES': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'WAREHOUSE': return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
      default: return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex flex-col w-64 bg-slate-900/60 backdrop-blur-xl border-r border-slate-800/80 p-5 fixed h-full z-30">
        <div className="flex items-center space-x-3 px-2 mb-8">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-600/30">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-100 tracking-tight leading-none">ApexERP</h1>
            <span className="text-[10px] text-slate-400 font-mono">Enterprise Operations</span>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-500'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Card & Logout */}
        <div className="pt-4 border-t border-slate-800/80 mt-auto">
          <div className="p-3 bg-slate-950/60 border border-slate-800/60 rounded-xl mb-3 flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/20 text-indigo-400 font-bold flex items-center justify-center text-sm border border-indigo-500/30">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-slate-200 truncate">{user?.name || 'User'}</p>
              <span className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-mono border mt-0.5 ${getRoleBadgeColor(user?.role)}`}>
                {user?.role || 'GUEST'}
              </span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-slate-800/50 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 rounded-xl text-sm font-medium transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Header Bar */}
        <header className="h-16 bg-slate-900/40 backdrop-blur-md border-b border-slate-800/60 px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center space-x-3 lg:hidden">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 text-slate-400 hover:text-white bg-slate-800 rounded-lg"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <span className="font-bold text-slate-200">ApexERP</span>
          </div>

          <div className="hidden lg:flex items-center space-x-2 text-xs text-slate-400">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Role Permissions Active: <strong className="text-slate-200">{user?.role}</strong></span>
          </div>

          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <span className="block text-xs font-semibold text-slate-200">{user?.email}</span>
              <span className="text-[10px] text-slate-500 font-mono">System ID: {user?.id?.slice(0, 8)}...</span>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="p-6 flex-1 min-w-0">{children}</main>
      </div>
    </div>
  );
}
