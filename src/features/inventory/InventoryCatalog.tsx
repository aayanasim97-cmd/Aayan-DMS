import React, { useState, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Package, 
  Plus, 
  Search, 
  RefreshCw, 
  AlertTriangle,
  Calendar,
  Database,
  X
} from 'lucide-react';
import { db, type LocalProduct } from '../../core/db/dexie';

const INITIAL_PRODUCTS: Omit<LocalProduct, 'id'>[] = [
  { name: 'Premium Cola 1.5L', sku: 'COL-15L', stock: 120, price: 180, batchNumber: 'B-COL908', category: 'Beverages', expiryDate: new Date('2027-06-30'), synced: true },
  { name: 'Fresh Orange Juice 250ml', sku: 'JUC-250', stock: 15, price: 70, batchNumber: 'B-JUC451', category: 'Juices', expiryDate: new Date('2026-12-15'), synced: true },
  { name: 'Mineral Water 500ml', sku: 'WTR-500', stock: 350, price: 40, batchNumber: 'B-WTR098', category: 'Water', expiryDate: new Date('2027-11-20'), synced: true },
  { name: 'Chocolate Wafer Biscuits', sku: 'BIS-CHOC', stock: 0, price: 50, batchNumber: 'B-BIS112', category: 'Confectionery', expiryDate: new Date('2026-09-10'), synced: true }
];

export const InventoryCatalog: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  
  // Modal State
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<LocalProduct | null>(null);
  const [restockAmount, setRestockAmount] = useState('');
  const [newPrice, setNewPrice] = useState('');

  // Add Product Form State
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    stock: '',
    price: '',
    batchNumber: '',
    category: 'Beverages',
    expiryDate: ''
  });

  // Query products from Dexie.js
  const products = useLiveQuery(() => db.products.toArray()) || [];

  // Seed local Dexie if completely empty
  useEffect(() => {
    if (products.length === 0) {
      INITIAL_PRODUCTS.forEach(async (item) => {
        await db.products.add(item);
      });
    }
  }, [products]);

  // Categories list derived dynamically
  const categories = ['All', ...Array.from(new Set(products.map(p => p.category)))];

  // Filtering & Fuzzy search logic
  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
    const matchesSearch = 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.batchNumber.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Helper: Expiry status calculator
  const getExpiryStatus = (date?: Date) => {
    if (!date) return { label: 'No Expiry', color: 'text-neutral-400 bg-neutral-900 border-neutral-800' };
    const today = new Date();
    const expiry = new Date(date);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return { label: 'Expired', color: 'text-rose-400 bg-rose-950/40 border-rose-900/40 animate-pulse' };
    } else if (diffDays <= 90) {
      return { label: `Expiring (${diffDays}d)`, color: 'text-amber-400 bg-amber-950/40 border-amber-900/40' };
    } else {
      return { label: 'Good', color: 'text-emerald-450 bg-emerald-950/30 border-emerald-900/20' };
    }
  };

  // Restock handler
  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct || !selectedProduct.id || !restockAmount) return;

    const currentStock = selectedProduct.stock;
    const quantityToAdd = parseInt(restockAmount, 10);
    const updatedStock = Math.max(0, currentStock + quantityToAdd);
    const updatedPrice = newPrice ? parseFloat(newPrice) : selectedProduct.price;

    await db.products.update(selectedProduct.id, {
      stock: updatedStock,
      price: updatedPrice,
      synced: false // Trigger sync engine auto-flush
    });

    setShowRestockModal(false);
    setSelectedProduct(null);
    setRestockAmount('');
    setNewPrice('');
  };

  // Add Product handler
  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { name, sku, stock, price, batchNumber, category, expiryDate } = newProduct;
    if (!name || !sku || !stock || !price || !batchNumber) return;

    await db.products.add({
      name,
      sku: sku.toUpperCase(),
      stock: parseInt(stock, 10),
      price: parseFloat(price),
      batchNumber: batchNumber.toUpperCase(),
      category,
      expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      synced: false // Mark unsynced for sqlite synchronization
    });

    setShowAddModal(false);
    setNewProduct({
      name: '',
      sku: '',
      stock: '',
      price: '',
      batchNumber: '',
      category: 'Beverages',
      expiryDate: ''
    });
  };

  // Modal Animation Variants
  const modalVariants = {
    hidden: { scale: 0.95, opacity: 0 },
    visible: { scale: 1, opacity: 1, transition: { type: 'spring' as const, duration: 0.3 } },
    exit: { scale: 0.95, opacity: 0, transition: { duration: 0.2 } }
  };

  return (
    <div className="bg-[#090a0f] text-neutral-100 font-sans min-h-screen relative z-10 max-w-7xl mx-auto px-4 py-8 md:px-8 space-y-8">
      
      {/* Background glow effects */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-[20%] right-[-10%] w-[40%] h-[40%] rounded-full bg-indigo-950/10 blur-[130px]" />
        <div className="absolute bottom-[20%] left-[-10%] w-[40%] h-[40%] rounded-full bg-emerald-950/5 blur-[130px]" />
      </div>

      <div className="relative z-10 space-y-6">
        
        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-900 pb-6">
          <div>
            <div className="flex items-center gap-2 text-xs text-indigo-400 font-bold tracking-wider uppercase mb-1">
              <Package className="w-3.5 h-3.5" />
              Warehouse Logs & Catalog
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-neutral-50 to-neutral-400 bg-clip-text text-transparent">
              Inventory Management
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(99,102,241,0.25)]"
            >
              <Plus className="w-4 h-4" /> Add New Item
            </button>
            <div className="flex items-center gap-2 bg-neutral-900/40 backdrop-blur-md border border-neutral-800 px-3 py-2 rounded-xl text-[10px] text-neutral-400">
              <Database className="w-3.5 h-3.5 text-indigo-400" />
              IndexedDB Mirror: {products.length} Products
            </div>
          </div>
        </header>

        {/* Filter and Search Bar Container */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-neutral-950/40 backdrop-blur-md border border-neutral-900 p-4 rounded-2xl">
          {/* Fuzzy Search Box */}
          <div className="relative md:col-span-2 group">
            <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-3.5 group-focus-within:text-indigo-400 transition-colors" />
            <input 
              type="text" 
              placeholder="Search by product name, SKU, or batch..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full bg-neutral-900/60 border border-neutral-800 rounded-xl py-3 pl-10 pr-4 text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:bg-neutral-900 transition-all font-sans"
            />
          </div>

          {/* Category Dropdown */}
          <div className="relative">
            <select 
              value={selectedCategory} 
              onChange={e => setSelectedCategory(e.target.value)}
              className="w-full bg-neutral-900/60 border border-neutral-800 rounded-xl py-3 px-4 text-xs text-neutral-300 focus:outline-none focus:border-indigo-500 appearance-none font-sans"
            >
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat === 'All' ? 'All Categories' : cat}</option>
              ))}
            </select>
            <div className="absolute right-4 top-4 pointer-events-none border-l-4 border-r-4 border-t-4 border-transparent border-t-neutral-400 w-0 h-0" />
          </div>
        </div>

        {/* Catalog Table */}
        <div className="bg-neutral-950/20 border border-neutral-900 rounded-2xl overflow-hidden backdrop-blur-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-neutral-900 text-neutral-500 bg-[#0a0b12]">
                  <th className="p-4 font-bold uppercase tracking-wider">Item Details</th>
                  <th className="p-4 font-bold uppercase tracking-wider">SKU Code</th>
                  <th className="p-4 font-bold uppercase tracking-wider">Stock Count</th>
                  <th className="p-4 font-bold uppercase tracking-wider">Batch Ref</th>
                  <th className="p-4 font-bold uppercase tracking-wider">Expiry Status</th>
                  <th className="p-4 font-bold uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-900">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-neutral-500">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <AlertTriangle className="w-8 h-8 text-neutral-600" />
                        <span className="text-xs font-semibold">No inventory matches search query</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map(product => {
                    const expiry = getExpiryStatus(product.expiryDate);
                    const isOutOfStock = product.stock === 0;
                    const isLowStock = product.stock > 0 && product.stock <= 20;

                    return (
                      <tr key={product.id} className="hover:bg-neutral-900/30 transition-colors">
                        {/* Name and Price */}
                        <td className="p-4">
                          <div className="font-semibold text-neutral-200 text-sm">{product.name}</div>
                          <div className="text-[10px] text-neutral-500 mt-0.5">{product.category} • PKR {product.price}</div>
                        </td>

                        {/* SKU */}
                        <td className="p-4 font-mono text-neutral-400 font-bold">
                          {product.sku}
                        </td>

                        {/* Stock count status */}
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-extrabold text-neutral-100">
                              {product.stock}
                            </span>
                            {isOutOfStock ? (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold bg-rose-950/50 text-rose-400 border border-rose-900/30">
                                Out of Stock
                              </span>
                            ) : isLowStock ? (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold bg-amber-950/50 text-amber-400 border border-amber-900/30">
                                Low Stock
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[8px] font-extrabold bg-emerald-950/40 text-emerald-450 border border-emerald-900/20">
                                In Stock
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Batch Number */}
                        <td className="p-4 font-mono text-neutral-400">
                          {product.batchNumber}
                        </td>

                        {/* Expiry Status */}
                        <td className="p-4">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold border ${expiry.color}`}>
                            <Calendar className="w-3 h-3" />
                            {expiry.label}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="p-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {/* Synced Icon */}
                            {!product.synced && (
                              <span className="flex items-center gap-1 text-[9px] font-bold text-amber-400 bg-amber-950/20 border border-amber-900/30 px-1.5 py-0.5 rounded animate-pulse">
                                <RefreshCw className="w-2.5 h-2.5 animate-spin" /> Unsynced
                              </span>
                            )}
                            
                            <button 
                              onClick={() => {
                                setSelectedProduct(product);
                                setShowRestockModal(true);
                              }}
                              className="px-3 py-1.5 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-300 hover:text-white rounded-lg font-bold text-[10px] active:scale-95 transition-all"
                            >
                              Restock
                            </button>
                          </div>
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* --- STOCK RESTOCK MODAL --- */}
      <AnimatePresence>
        {showRestockModal && selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-md rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => {
                  setShowRestockModal(false);
                  setSelectedProduct(null);
                }}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <RefreshCw className="w-5 h-5 text-indigo-400" />
                <div>
                  <h3 className="text-base font-bold text-neutral-100">Restock Product</h3>
                  <div className="text-[10px] text-neutral-500 font-mono mt-0.5">{selectedProduct.sku}</div>
                </div>
              </div>

              <form onSubmit={handleRestockSubmit} className="space-y-4 font-sans">
                <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-900">
                  <div className="text-[10px] text-neutral-500">Selected Product</div>
                  <div className="text-sm font-bold text-neutral-200 mt-1">{selectedProduct.name}</div>
                  <div className="text-xs text-neutral-400 font-mono mt-0.5">Current Stock: {selectedProduct.stock} items</div>
                </div>

                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Quantity Adjustment</label>
                  <input 
                    type="number" 
                    placeholder="e.g. 50 (or -10 to reduce)"
                    value={restockAmount}
                    onChange={e => setRestockAmount(e.target.value)}
                    required
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                  <div className="text-[9px] text-neutral-500 mt-1">Provide positive values to restock, or negative values to log inventory reductions.</div>
                </div>

                <div>
                  <label className="text-[10px] text-neutral-500 block mb-1">Adjust Unit Price (PKR) - Optional</label>
                  <input 
                    type="number" 
                    placeholder={`Keep current: PKR ${selectedProduct.price}`}
                    value={newPrice}
                    onChange={e => setNewPrice(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => {
                      setShowRestockModal(false);
                      setSelectedProduct(null);
                    }}
                    className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-neutral-400 hover:text-neutral-300 rounded-xl text-xs font-bold active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(99,102,241,0.2)]"
                  >
                    Save Stock Settings
                  </button>
                </div>
              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* --- ADD NEW PRODUCT MODAL --- */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-neutral-900 border border-neutral-800 w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl p-6 relative"
            >
              <button 
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-200 p-1.5 hover:bg-neutral-800 rounded-lg active:scale-95 transition-all"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-3 border-b border-neutral-800 pb-4 mb-4">
                <Package className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-neutral-100">Register New Inventory Product</h3>
              </div>

              <form onSubmit={handleAddSubmit} className="space-y-4 font-sans text-xs">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Product Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Pepsi Cola 500ml"
                      value={newProduct.name}
                      onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
                      required
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">SKU Code</label>
                    <input 
                      type="text" 
                      placeholder="e.g. PEP-500"
                      value={newProduct.sku}
                      onChange={e => setNewProduct({ ...newProduct, sku: e.target.value })}
                      required
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Stock Count</label>
                    <input 
                      type="number" 
                      placeholder="100"
                      value={newProduct.stock}
                      onChange={e => setNewProduct({ ...newProduct, stock: e.target.value })}
                      required
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Price (PKR)</label>
                    <input 
                      type="number" 
                      placeholder="120"
                      value={newProduct.price}
                      onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                      required
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Batch Number</label>
                    <input 
                      type="text" 
                      placeholder="B-PEP301"
                      value={newProduct.batchNumber}
                      onChange={e => setNewProduct({ ...newProduct, batchNumber: e.target.value })}
                      required
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Category</label>
                    <select 
                      value={newProduct.category}
                      onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-300 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="Beverages">Beverages</option>
                      <option value="Juices">Juices</option>
                      <option value="Water">Water</option>
                      <option value="Confectionery">Confectionery</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] text-neutral-500 block mb-1">Expiry Date</label>
                    <input 
                      type="date" 
                      value={newProduct.expiryDate}
                      onChange={e => setNewProduct({ ...newProduct, expiryDate: e.target.value })}
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2.5 text-neutral-300 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button 
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-neutral-800 hover:bg-neutral-750 text-neutral-400 hover:text-neutral-300 rounded-xl text-xs font-bold active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold active:scale-95 transition-all shadow-[0_4px_12px_rgba(99,102,241,0.2)]"
                  >
                    Register Product
                  </button>
                </div>

              </form>

            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
