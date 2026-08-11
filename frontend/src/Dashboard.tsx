import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api';
import {
  Users,
  Package,
  AlertTriangle,
  FileText,
  TrendingUp,
  ArrowRight,
  Plus,
  Boxes
} from 'lucide-react';

interface DashboardSummary {
  totalCustomers: number;
  totalProducts: number;
  lowStockCount: number;
  todayChallansCount: number;
  todayRevenue: number;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  stockQuantity: number;
  minStockLevel: number;
  price: number;
}

interface Challan {
  id: string;
  challanNumber: string;
  status: string;
  totalAmount: number;
  createdAt: string;
  customer: { name: string; company?: string };
}

export default function Dashboard() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [lowStockProducts, setLowStockProducts] = useState<Product[]>([]);
  const [recentChallans, setRecentChallans] = useState<Challan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dashboard/summary');
      setSummary(res.data.summary);
      setLowStockProducts(res.data.lowStockProducts || []);
      setRecentChallans(res.data.recentChallans || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500 mr-3" />
        <span>Loading Executive Overview...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-indigo-900/40 via-slate-900 to-slate-900 p-6 rounded-2xl border border-indigo-500/20 shadow-xl">
        <div>
          <h2 className="text-2xl font-bold text-slate-100">Enterprise Dashboard Overview</h2>
          <p className="text-sm text-slate-400 mt-1">Real-time CRM telemetry, inventory movement, and sales challan tracking</p>
        </div>
        <div className="flex items-center space-x-3">
          <Link
            to="/challans"
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/25 flex items-center space-x-2 transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Sales Challan</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Customers</span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center border border-blue-500/20">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-100">{summary?.totalCustomers || 0}</div>
          <Link to="/customers" className="text-xs text-blue-400 hover:underline mt-2 inline-flex items-center space-x-1">
            <span>Manage CRM Clients</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Inventory Products</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-100">{summary?.totalProducts || 0}</div>
          <Link to="/products" className="text-xs text-emerald-400 hover:underline mt-2 inline-flex items-center space-x-1">
            <span>View Master Catalog</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Low Stock Alerts</span>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
              (summary?.lowStockCount || 0) > 0 ? 'bg-amber-500/10 text-amber-400 border-amber-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-amber-400">{summary?.lowStockCount || 0}</div>
          <Link to="/products?lowStock=true" className="text-xs text-amber-400 hover:underline mt-2 inline-flex items-center space-x-1">
            <span>Inspect Restock Needs</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 p-5 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Today's Revenue</span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-bold text-slate-100">${(summary?.todayRevenue || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
          <p className="text-xs text-slate-500 mt-2">{summary?.todayChallansCount || 0} Challans Issued Today</p>
        </div>
      </div>

      {/* Main Grid: Low Stock Alert & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Sales Challans (2 cols) */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <FileText className="w-5 h-5 text-indigo-400" />
              <h3 className="text-lg font-bold text-slate-100">Recent Sales Challans</h3>
            </div>
            <Link to="/challans" className="text-xs text-indigo-400 hover:underline font-semibold flex items-center space-x-1">
              <span>View All</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentChallans.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">No sales challans issued yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
                    <th className="py-3 px-2">Challan #</th>
                    <th className="py-3 px-2">Customer</th>
                    <th className="py-3 px-2">Status</th>
                    <th className="py-3 px-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentChallans.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-2 font-mono font-semibold text-indigo-400">{c.challanNumber}</td>
                      <td className="py-3 px-2">
                        <span className="font-medium text-slate-200 block">{c.customer?.name}</span>
                        {c.customer?.company && <span className="text-[11px] text-slate-500">{c.customer.company}</span>}
                      </td>
                      <td className="py-3 px-2">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                          c.status === 'CONFIRMED'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : c.status === 'DRAFT'
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        }`}>
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-semibold text-slate-200">${c.totalAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Low Stock Alerts Sidebar (1 col) */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col">
          <div className="flex items-center space-x-3 mb-6">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-bold text-slate-100">Low Stock Warnings</h3>
          </div>

          {lowStockProducts.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-slate-500 text-sm">
              <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-2">
                <Boxes className="w-6 h-6" />
              </div>
              <span>All inventory levels are healthy!</span>
            </div>
          ) : (
            <div className="space-y-3 flex-1 overflow-y-auto max-h-96 pr-1">
              {lowStockProducts.map((p) => (
                <div key={p.id} className="p-3 bg-slate-950 border border-amber-500/20 rounded-xl flex items-center justify-between">
                  <div>
                    <span className="font-mono text-xs text-amber-400 font-semibold block">{p.sku}</span>
                    <span className="text-xs text-slate-200 font-medium line-clamp-1">{p.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-rose-400 block">{p.stockQuantity} Left</span>
                    <span className="text-[10px] text-slate-500">Min: {p.minStockLevel}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
