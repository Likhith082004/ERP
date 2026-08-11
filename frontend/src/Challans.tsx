import React, { useEffect, useState } from 'react';
import { api } from './api';
import { auth } from './auth';
import {
  FileText,
  Search,
  Plus,
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Printer,
  AlertTriangle,
  X,
  ChevronLeft,
  ChevronRight,
  User,
  Package
} from 'lucide-react';

interface ChallanItem {
  id?: string;
  productId: string;
  productName?: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  product?: { sku: string; name: string; stockQuantity: number };
}

interface Challan {
  id: string;
  challanNumber: string;
  customerId: string;
  status: 'DRAFT' | 'CONFIRMED' | 'CANCELLED';
  totalAmount: number;
  notes?: string;
  createdAt: string;
  confirmedAt?: string;
  cancelledAt?: string;
  customer?: { id: string; name: string; company?: string; email?: string; phone?: string; address?: string };
  createdBy?: { name: string; role: string };
  items?: ChallanItem[];
  _count?: { items: number };
}

interface CustomerOption {
  id: string;
  name: string;
  company?: string;
}

interface ProductOption {
  id: string;
  sku: string;
  name: string;
  price: number;
  stockQuantity: number;
}

export default function Challans() {
  const [challans, setChallans] = useState<Challan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusTab, setStatusTab] = useState<'ALL' | 'DRAFT' | 'CONFIRMED' | 'CANCELLED'>('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Drawers
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [selectedChallan, setSelectedChallan] = useState<Challan | null>(null);

  // Options for Dropdowns
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);

  // Draft Creation Form
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [challanNotes, setChallanNotes] = useState('');
  const [draftItems, setDraftItems] = useState<{ productId: string; quantity: number; unitPrice: number; subtotal: number }[]>([
    { productId: '', quantity: 1, unitPrice: 0, subtotal: 0 },
  ]);

  const [stockError, setStockError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const canCreate = auth.hasRole('ADMIN', 'SALES', 'MANAGER');
  const canConfirm = auth.hasRole('ADMIN', 'MANAGER', 'SALES');
  const canCancel = auth.hasRole('ADMIN', 'MANAGER');

  useEffect(() => {
    fetchChallans();
  }, [search, statusTab, page]);

  const fetchChallans = async () => {
    try {
      setLoading(true);
      const res = await api.get('/challans', {
        params: {
          search,
          status: statusTab === 'ALL' ? undefined : statusTab,
          page,
          limit: 8,
        },
      });
      setChallans(res.data.challans);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err) {
      console.error('Failed to load challans:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = async () => {
    try {
      setStockError('');
      const [custRes, prodRes] = await Promise.all([
        api.get('/customers?limit=100'),
        api.get('/products?limit=100'),
      ]);
      setCustomers(custRes.data.customers);
      setProducts(prodRes.data.products);
      if (custRes.data.customers.length > 0) {
        setSelectedCustomerId(custRes.data.customers[0].id);
      }
      setIsCreateModalOpen(true);
    } catch (err) {
      console.error('Failed to load dropdown options:', err);
    }
  };

  const handleProductSelect = (index: number, productId: string) => {
    const prod = products.find((p) => p.id === productId);
    const newItems = [...draftItems];
    const unitPrice = prod ? prod.price : 0;
    const quantity = newItems[index].quantity || 1;
    newItems[index] = {
      productId,
      quantity,
      unitPrice,
      subtotal: unitPrice * quantity,
    };
    setDraftItems(newItems);
  };

  const handleQuantityChange = (index: number, quantity: number) => {
    const newItems = [...draftItems];
    const qty = Math.max(1, quantity);
    const unitPrice = newItems[index].unitPrice;
    newItems[index] = {
      ...newItems[index],
      quantity: qty,
      subtotal: unitPrice * qty,
    };
    setDraftItems(newItems);
  };

  const addItemRow = () => {
    setDraftItems([...draftItems, { productId: '', quantity: 1, unitPrice: 0, subtotal: 0 }]);
  };

  const removeItemRow = (index: number) => {
    if (draftItems.length === 1) return;
    setDraftItems(draftItems.filter((_, i) => i !== index));
  };

  const calculateGrandTotal = () => {
    return draftItems.reduce((sum, item) => sum + item.subtotal, 0);
  };

  const handleSaveDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setStockError('');

    const validItems = draftItems.filter((i) => i.productId !== '');
    if (validItems.length === 0) {
      setStockError('Please select at least one product line item');
      return;
    }

    try {
      setActionLoading(true);
      await api.post('/challans', {
        customerId: selectedCustomerId,
        notes: challanNotes,
        items: validItems.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
      });
      setIsCreateModalOpen(false);
      resetDraftForm();
      fetchChallans();
    } catch (err: any) {
      setStockError(err.response?.data?.error || 'Failed to create sales challan draft');
    } finally {
      setActionLoading(false);
    }
  };

  const openDetailsModal = async (id: string) => {
    try {
      setStockError('');
      const res = await api.get(`/challans/${id}`);
      setSelectedChallan(res.data.challan);
      setIsDetailsModalOpen(true);
    } catch (err) {
      console.error('Failed to load challan details:', err);
    }
  };

  const handleConfirmChallan = async () => {
    if (!selectedChallan) return;
    setStockError('');
    setActionLoading(true);

    try {
      const res = await api.post(`/challans/${selectedChallan.id}/confirm`);
      setSelectedChallan(res.data.challan);
      fetchChallans();
      alert(`Sales Challan ${res.data.challan.challanNumber} Confirmed Successfully! Stock Deducted.`);
    } catch (err: any) {
      setStockError(err.response?.data?.error || 'Failed to confirm sales challan');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelChallan = async () => {
    if (!selectedChallan) return;
    if (!window.confirm(`Are you sure you want to CANCEL Challan ${selectedChallan.challanNumber}?`)) return;

    setStockError('');
    setActionLoading(true);

    try {
      const res = await api.post(`/challans/${selectedChallan.id}/cancel`);
      setSelectedChallan(res.data.challan);
      fetchChallans();
      alert(`Sales Challan ${res.data.challan.challanNumber} Cancelled. Stock Restored.`);
    } catch (err: any) {
      setStockError(err.response?.data?.error || 'Failed to cancel sales challan');
    } finally {
      setActionLoading(false);
    }
  };

  const resetDraftForm = () => {
    setSelectedCustomerId('');
    setChallanNotes('');
    setDraftItems([{ productId: '', quantity: 1, unitPrice: 0, subtotal: 0 }]);
    setStockError('');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-400" />
            Sales Challan Management
          </h2>
          <p className="text-sm text-slate-400">Complete draft creation, stock validation, and atomic confirmation workflow</p>
        </div>

        {canCreate && (
          <button
            onClick={openCreateModal}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-xl shadow-lg shadow-indigo-600/25 flex items-center space-x-2 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Create Draft Challan</span>
          </button>
        )}
      </div>

      {/* Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        {/* Status Filter Tabs */}
        <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs font-semibold">
          {(['ALL', 'DRAFT', 'CONFIRMED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => { setStatusTab(tab); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusTab === tab
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search Challan # or Customer..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 pl-10 pr-4 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Challans Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-slate-500">Loading sales challans...</div>
        ) : challans.length === 0 ? (
          <div className="p-12 text-center text-slate-500">No sales challans found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-950/60 border-b border-slate-800 text-xs text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Challan Number</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Issued Date</th>
                  <th className="py-3.5 px-4 text-right">Total Amount</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {challans.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-400">
                      {c.challanNumber}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-slate-200 block">{c.customer?.name}</span>
                      {c.customer?.company && <span className="text-xs text-slate-500">{c.customer.company}</span>}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        c.status === 'CONFIRMED'
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                          : c.status === 'DRAFT'
                          ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                          : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                      }`}>
                        {c.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs font-mono text-slate-400">
                      {new Date(c.createdAt).toLocaleDateString()}
                    </td>

                    <td className="py-3.5 px-4 text-right font-bold text-slate-100">
                      ${c.totalAmount.toFixed(2)}
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openDetailsModal(c.id)}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-indigo-400 text-xs font-semibold rounded-lg flex items-center space-x-1 ml-auto transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View Details</span>
                      </button>
                    </td>
                  </tr>
                ))}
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

      {/* Create Draft Sales Challan Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-slate-100">Generate New Sales Challan (Draft)</h3>
                <span className="text-xs text-slate-400">Select customer and line items with real-time snapshot pricing</span>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-500 hover:text-slate-200">
                <X className="w-5 h-5" />
              </button>
            </div>

            {stockError && (
              <div className="mb-4 p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{stockError}</span>
              </div>
            )}

            <form onSubmit={handleSaveDraft} className="flex-1 overflow-y-auto space-y-5 pr-1">
              <div>
                <label className="block text-xs text-slate-400 mb-1 font-semibold">Select Customer *</label>
                <select
                  required
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-slate-200 focus:border-indigo-500"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.company ? `(${c.company})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Line Items Picker */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Line Items</label>
                  <button
                    type="button"
                    onClick={addItemRow}
                    className="text-xs text-indigo-400 hover:underline flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item Line</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {draftItems.map((item, index) => (
                    <div key={index} className="p-3 bg-slate-950 border border-slate-800 rounded-xl grid grid-cols-12 gap-3 items-center">
                      <div className="col-span-6">
                        <select
                          required
                          value={item.productId}
                          onChange={(e) => handleProductSelect(index, e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                        >
                          <option value="">-- Choose Product --</option>
                          {products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.sku} - {p.name} (Available: {p.stockQuantity}) - ${p.price.toFixed(2)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="col-span-2">
                        <input
                          type="number"
                          min="1"
                          required
                          placeholder="Qty"
                          value={item.quantity}
                          onChange={(e) => handleQuantityChange(index, parseInt(e.target.value, 10) || 1)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 text-center"
                        />
                      </div>

                      <div className="col-span-3 text-right text-xs font-mono font-bold text-slate-200">
                        ${item.subtotal.toFixed(2)}
                      </div>

                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() => removeItemRow(index)}
                          disabled={draftItems.length === 1}
                          className="text-slate-600 hover:text-rose-400 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Notes / Instructions</label>
                <textarea
                  rows={2}
                  value={challanNotes}
                  onChange={(e) => setChallanNotes(e.target.value)}
                  placeholder="e.g., Deliver to warehouse gate #2"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:border-indigo-500"
                />
              </div>

              {/* Total Calculation */}
              <div className="p-4 bg-slate-950 border border-indigo-500/20 rounded-xl flex items-center justify-between">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Calculated Grand Total:</span>
                <span className="text-xl font-bold text-indigo-400">${calculateGrandTotal().toFixed(2)}</span>
              </div>

              <div className="pt-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-xl hover:bg-slate-700 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg transition"
                >
                  {actionLoading ? 'Saving Draft...' : 'Save Draft Challan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Challan Details View Modal */}
      {isDetailsModalOpen && selectedChallan && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div>
                <span className="font-mono text-xl font-bold text-indigo-400 block">{selectedChallan.challanNumber}</span>
                <span className="text-xs text-slate-400">Sales Challan Document View</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg flex items-center space-x-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Document</span>
                </button>
                <button onClick={() => setIsDetailsModalOpen(false)} className="text-slate-500 hover:text-slate-200">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Error Notification Alert */}
            {stockError && (
              <div className="mt-4 p-3.5 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs rounded-xl flex items-start space-x-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                <span>{stockError}</span>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-6 pt-4 pr-1">
              {/* Status Header */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
                <div>
                  <span className="text-slate-500 block uppercase">Status</span>
                  <span className={`font-bold inline-block mt-1 px-2 py-0.5 rounded text-[10px] border ${
                    selectedChallan.status === 'CONFIRMED'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : selectedChallan.status === 'DRAFT'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                  }`}>
                    {selectedChallan.status}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Customer</span>
                  <span className="font-semibold text-slate-200 block mt-1">{selectedChallan.customer?.name}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Issued Date</span>
                  <span className="font-mono text-slate-300 block mt-1">{new Date(selectedChallan.createdAt).toLocaleDateString()}</span>
                </div>
                <div>
                  <span className="text-slate-500 block uppercase">Total Amount</span>
                  <span className="font-bold text-indigo-400 block mt-1 text-sm">${selectedChallan.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              {selectedChallan.notes && (
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300">
                  <span className="text-slate-500 block font-semibold mb-1 uppercase">Notes & Special Instructions</span>
                  {selectedChallan.notes}
                </div>
              )}

              {/* Itemized Table */}
              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Itemized Product Breakdown</h4>
                <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 uppercase">
                        <th className="py-2.5 px-3">Product Title</th>
                        <th className="py-2.5 px-3">Unit Price</th>
                        <th className="py-2.5 px-3 text-center">Qty</th>
                        <th className="py-2.5 px-3 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {selectedChallan.items?.map((item) => (
                        <tr key={item.id}>
                          <td className="py-2.5 px-3 font-medium text-slate-200">
                            {item.productName}
                            {item.product?.sku && <span className="font-mono text-[10px] text-slate-500 block">SKU: {item.product.sku}</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">${item.unitPrice.toFixed(2)}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-slate-200">{item.quantity}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-indigo-400">${item.subtotal.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Workflow Action Bar */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-mono">ID: {selectedChallan.id.slice(0, 8)}...</span>

              <div className="flex items-center space-x-3">
                {selectedChallan.status === 'DRAFT' && canConfirm && (
                  <button
                    onClick={handleConfirmChallan}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-600/25 flex items-center space-x-1.5 transition disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{actionLoading ? 'Processing...' : 'Confirm & Deduct Stock'}</span>
                  </button>
                )}

                {selectedChallan.status !== 'CANCELLED' && canCancel && (
                  <button
                    onClick={handleCancelChallan}
                    disabled={actionLoading}
                    className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold text-xs rounded-xl flex items-center space-x-1.5 transition disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>{actionLoading ? 'Processing...' : 'Cancel Challan'}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
