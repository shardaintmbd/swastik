import { NavLink, Outlet } from "react-router-dom";
import { Receipt, ShoppingBag, History, Package, Flame } from "lucide-react";

const navCls = ({ isActive }) =>
  `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150 ${
    isActive
      ? "bg-amber-500 text-white shadow-sm"
      : "text-gray-700 hover:bg-amber-50 hover:text-amber-700"
  }`;

export default function AppShell() {
  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col" data-testid="app-shell">
      <div className="marigold-strip print-strip" />
      <header className="no-print bg-white border-b border-[#E5E7EB]">
        <div className="px-4 lg:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white">
              <Flame className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <div className="font-display font-extrabold text-lg tracking-tight text-gray-900">
                Swastik Emporium
              </div>
              <div className="text-[11px] uppercase tracking-[0.18em] text-amber-700 font-semibold">
                Moradabad · Pooja Bhandar
              </div>
            </div>
          </div>
          <nav className="flex items-center gap-1" data-testid="main-nav">
            <NavLink to="/" end className={navCls} data-testid="nav-pos">
              <ShoppingBag className="w-4 h-4" /> Billing
            </NavLink>
            <NavLink to="/history" className={navCls} data-testid="nav-history">
              <History className="w-4 h-4" /> Bills
            </NavLink>
            <NavLink to="/menu" className={navCls} data-testid="nav-menu">
              <Package className="w-4 h-4" /> Menu
            </NavLink>
          </nav>
          <div className="hidden md:flex items-center gap-2 text-xs text-gray-600">
            <Receipt className="w-4 h-4 text-amber-600" />
            <span className="font-mono">GST-Ready POS</span>
          </div>
        </div>
      </header>
      <main className="flex-1 min-h-0">
        <Outlet />
      </main>
    </div>
  );
}
