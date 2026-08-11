import React, { useEffect, useState } from 'react';
import { api } from './api';
import { auth } from './auth';
import {
  Package,
  Search,
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  History,
  X,
  ChevronLeft,
  ChevronRight,
  Boxes
} from 'lucide-react';

interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  price: number;
  stockQuantity: number;
  minStockLevel: number;
}

interface StockMovement {
  id: string;
  quantity: number;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  reference?: string;
  note?: string;
  createdAt: string;
  createdBy?: { name: string; role: string };
}

export default function Products() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockFilter, setLowStockFilter] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [error, setError] = useState('');

  // Form State for Product Create/Edit
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    price: 0,
    stockQuantity: 0,
    minStockLevel: 5,
  });

  // Stock Movement Form State
  const [stockForm, setStockForm] = useState({
    quantity: 1,
    type: 'IN' as 'IN' | 'OUT' | 'ADJUSTMENT',
    reference: '',
    note: '',
  });

  const canManageProduct = auth.hasRole('ADMIN', 'MANAGER', 'WAREHOUSE');
  const canDeleteProduct = auth.hasRole('ADMIN');

  useEffect(() => {
    fetchProducts();
  }, [search, lowStockFilter, page]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const res = await api.get('/products', {
        params: { search, lowStock: lowStockFilter ? 'true' : undefined, page, limit: 8 },
      });
      setProducts(res.data.products);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err) {
      console.error('Failed to load products:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/products', {
        ...formData,
        price: Number(formData.price),
        stockQuantity: Number(formData.stockQuantity),
        minStockLevel: Number(formData.minStockLevel),
      });
      setIsAddModalOpen(false);
      resetProductForm();
      fetchProducts();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create product');
    }
  };

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setError('');
    try {
      await api.put(`/products/${selectedProduct.id}`, {
        ...formData,
        price: Number(formData.price),
        stockQuantity: Number(formData.stockQuantity),
        minStockLevel: Number(formData.minStockLevel),
      });
      setIsEditModalOpen(false);
      setSelectedProduct(null);
      resetProductForm();
      fetchProducts();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to update product');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await api.delete(`/products/${id}`);
      fetchProducts();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to delete product');
    }
  };

  const handleRecordStockMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setError('');
    try {
      await api.post(`/products/${selectedProduct.id}/stock`, {
        ...stockForm,
        quantity: Number(stockForm.quantity),
      });
      setIsStockModalOpen(false);
      setSelectedProduct(null);
      fetchProducts();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to record stock movement');
    }
  };

  const openHistoryDrawer = async (p: Product) => {
    setSelectedProduct(p);
    setIsHistoryDrawerOpen(true);
    try {
      const res = await api.get(`/products/${p.id}/stock`);
      setMovements(res.data.movements);
    } catch (err) {
      console.error('Failed to load stock movements:', err);
    }
  };

  const openEditModal = (p: Product) => {
    setSelectedProduct(p);
    setFormData({
      sku: p.sku,
      name: p.name,
      description: p.description || '',
      price: p.price,
      stockQuantity: p.stockQuantity,
      minStockLevel: p.minStockLevel,
    });
    setIsEditModalOpen(true);
  };

  const openStockModal = (p: Product) => {
    setSelectedProduct(p);
    setStockForm({ quantity: 1, type: 'IN', reference: '', note: '' });
    setError('');
    setIsStockModalOpen(true);
  };

  const resetProductForm = () => {
    setFormData({ sku: '', name: '', description: '', price: 0, stockQuantity: 0, minStockLevel: 5 });
    setError('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <Package className="w-6 h-6 text-emerald-400" />
            Inventory Master Catalog
          </h2>
          <p className="text-sm text-slate-400">Stock tracking, low stock alerts, and manual movement audit logs</p>
        </div>

        {canManageProduct && (
          <button
            onClick={() => { resetProductForm(); setIsAddModalOpen(true); }}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-emerald-600/25 flex items-center space-x-2 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by SKU, product name, or description..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-sm text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <button
          onClick={() => { setLowStockFilter(!lowStockFilter); setPage(1); }}
          className={`px-4 py-2 text-xs font-semibold rounded-xl border flex items-center space-x-2 transition w-full sm:w-auto justify-center ${
            lowStockFilter
              ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
              : 'bg-slate-950 text-slate-400 border-slate-800 hover:bg-slate-800'
          }`}
        >
          <AlertTriangle className="w-4 h-4" />
          <span>Low Stock Alerts Only</span>
        </button>
      </div>

      {/* Product Catalog Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading catalog...</div>
        ) : products.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No inventory products found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-4">SKU / Product</th>
                  <th className="py-3.5 px-4">Unit Price</th>
                  <th className="py-3.5 px-4">Available Stock</th>
                  <th className="py-3.5 px-4">Stock Adjust</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {products.map((p) => {
                  const isLow = p.stockQuantity <= p.minStockLevel;
                  return (
                    <tr key={p.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4">
                        <span className="font-mono text-xs text-emerald-400 font-semibold block">{p.sku}</span>
                        <span className="font-semibold text-slate-200 block">{p.name}</span>
                        {p.description && <span className="text-xs text-slate-500 line-clamp-1">{p.description}</span>}
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-slate-200">
                        ${p.price.toFixed(2)}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center space-x-2">
                          <span className={`text-sm font-bold ${isLow ? 'text-rose-400' : 'text-slate-100'}`}>
                            {p.stockQuantity}
                          </span>
                          {isLow && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>Low Stock</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-500">Min Threshold: {p.minStockLevel}</span>
                      </td>

                      <td className="py-3.5 px-4">
                        {canManageProduct && (
                          <button
                            onClick={() => openStockModal(p)}
                            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 text-xs font-semibold rounded-lg flex items-center space-x-1 transition"
                          >
                            <Boxes className="w-3.5 h-3.5" />
                            <span>Adjust Stock</span>
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => openHistoryDrawer(p)}
                          className="p-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-400 rounded-lg transition"
                          title="Movement History"
                        >
                          <History className="w-4 h-4" />
                        </button>
                        {canManageProduct && (
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition"
                            title="Edit Product"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {canDeleteProduct && (
                          <button
                            onClick={() => handleDeleteProduct(p.id)}
                            className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 rounded-lg transition"
                            title="Delete Product"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        <div className="p-4 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Page {page} of {totalPages}</span>
          <div className="flex items-center space-x-2">
            <button
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
              className="p-1.5 bg-slate-800 rounded-lg disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="p-1.5 bg-slate-800 rounded-lg disabled:opacity-40"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {(isAddModalOpen || isEditModalOpen) && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-slate-100">
                {isAddModalOpen ? 'Add Product Master' : 'Edit Product Master'}
              </h3>
              <button onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }} className="text-slate-500 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-lg">{error}</div>}

            <form onSubmit={isAddModalOpen ? handleCreateProduct : handleUpdateProduct} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">SKU Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="PROD-001"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 font-mono focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Unit Price ($) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Product Title *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Initial / Current Stock</label>
                  <input
                    type="number"
                    required
                    value={formData.stockQuantity}
                    onChange={(e) => setFormData({ ...formData, stockQuantity: parseInt(e.target.value, 10) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Min Stock Threshold</label>
                  <input
                    type="number"
                    required
                    value={formData.minStockLevel}
                    onChange={(e) => setFormData({ ...formData, minStockLevel: parseInt(e.target.value, 10) || 0 })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                />
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => { setIsAddModalOpen(false); setIsEditModalOpen(false); }}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-500"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Stock Movement Modal */}
      {isStockModalOpen && selectedProduct && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-slate-100">Manual Stock Movement</h3>
                <span className="text-xs font-mono text-emerald-400">{selectedProduct.sku} - {selectedProduct.name}</span>
              </div>
              <button onClick={() => setIsStockModalOpen(false)} className="text-slate-500 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-lg">{error}</div>}

            <form onSubmit={handleRecordStockMovement} className="space-y-4 text-sm">
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
                <span className="text-slate-400">Current Stock:</span>
                <span className="font-bold text-slate-100 text-sm">{selectedProduct.stockQuantity} Units</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Movement Type</label>
                  <select
                    value={stockForm.type}
                    onChange={(e) => setStockForm({ ...stockForm, type: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                  >
                    <option value="IN">IN (Stock Addition)</option>
                    <option value="OUT">OUT (Stock Reduction)</option>
                    <option value="ADJUSTMENT">ADJUSTMENT (Audit)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={stockForm.quantity}
                    onChange={(e) => setStockForm({ ...stockForm, quantity: parseInt(e.target.value, 10) || 1 })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Reference (PO / Invoice #)</label>
                <input
                  type="text"
                  placeholder="PO-2026-88"
                  value={stockForm.reference}
                  onChange={(e) => setStockForm({ ...stockForm, reference: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Audit Note</label>
                <input
                  type="text"
                  placeholder="Received fresh shipment batch"
                  value={stockForm.note}
                  onChange={(e) => setStockForm({ ...stockForm, note: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-slate-200 focus:border-emerald-500"
                />
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsStockModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-500"
                >
                  Confirm Movement
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Movement History Drawer */}
      {isHistoryDrawerOpen && selectedProduct && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex justify-end">
          <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full p-6 flex flex-col shadow-2xl">
            <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-800">
              <div>
                <h3 className="font-bold text-slate-100">{selectedProduct.name}</h3>
                <span className="text-xs font-mono text-emerald-400">Stock Audit Log ({selectedProduct.sku})</span>
              </div>
              <button onClick={() => setIsHistoryDrawerOpen(false)} className="text-slate-500 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {movements.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">No stock movements recorded yet.</div>
              ) : (
                movements.map((m) => {
                  const isPositive = m.quantity > 0;
                  return (
                    <div key={m.id} className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className={`font-bold flex items-center gap-1 ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {isPositive ? <ArrowUpRight className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                          <span>{m.type} ({m.quantity > 0 ? `+${m.quantity}` : m.quantity})</span>
                        </span>
                        <span className="font-mono text-[10px] text-slate-500">{new Date(m.createdAt).toLocaleDateString()}</span>
                      </div>
                      {m.reference && <div className="text-[11px] text-slate-400 font-mono">Ref: {m.reference}</div>}
                      {m.note && <div className="text-xs text-slate-300">{m.note}</div>}
                      <div className="text-[10px] text-slate-500 pt-1">By: {m.createdBy?.name || 'System'}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
