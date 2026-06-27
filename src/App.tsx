import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  LayoutDashboard,
  Syringe,
  Package,
  ArrowDownRight,
  ArrowUpRight,
  AlertTriangle,
  Plus,
  Search,
  Calendar,
  History,
  Trash2,
  X,
} from "lucide-react";

const INITIAL_INVENTORY = [
  {
    id: "1",
    name: "Vaksin Sinovac",
    type: "Vaksin",
    batch: "SV-2023-01",
    expiry: "2024-12-31",
    quantity: 1500,
    unit: "Dosis",
  },
  {
    id: "2",
    name: "Vaksin AstraZeneca",
    type: "Vaksin",
    batch: "AZ-2023-05",
    expiry: "2024-10-15",
    quantity: 800,
    unit: "Dosis",
  },
  {
    id: "3",
    name: "Vaksin BCG",
    type: "Vaksin",
    batch: "BCG-22-09",
    expiry: "2024-08-20",
    quantity: 120,
    unit: "Ampul",
  },
  {
    id: "4",
    name: "Spuit 3cc",
    type: "BMHP",
    batch: "SP-3-A",
    expiry: "2026-01-01",
    quantity: 5000,
    unit: "Pcs",
  },
  {
    id: "5",
    name: "Alkohol Swab",
    type: "BMHP",
    batch: "AS-99",
    expiry: "2027-05-01",
    quantity: 10000,
    unit: "Sachet",
  },
  {
    id: "6",
    name: "Safety Box 5L",
    type: "BMHP",
    batch: "SB-5L-2",
    expiry: "2030-01-01",
    quantity: 45,
    unit: "Box",
  },
  {
    id: "7",
    name: "Vaksin Polio (OPV)",
    type: "Vaksin",
    batch: "OPV-01",
    expiry: "2024-06-30",
    quantity: 30,
    unit: "Vial",
  },
];

const INITIAL_TRANSACTIONS = [
  {
    id: "t1",
    date: "2023-10-01",
    itemId: "1",
    type: "in",
    quantity: 2000,
    note: "Penerimaan Dinkes",
  },
  {
    id: "t2",
    date: "2023-10-15",
    itemId: "1",
    type: "out",
    quantity: 500,
    note: "Vaksinasi Massal Desa A",
  },
  {
    id: "t3",
    date: "2023-10-05",
    itemId: "4",
    type: "in",
    quantity: 6000,
    note: "Pembelian APBD",
  },
  {
    id: "t4",
    date: "2023-10-15",
    itemId: "4",
    type: "out",
    quantity: 1000,
    note: "Pemakaian Harian",
  },
];

const COLORS = [
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
];

export default function VaxStockApp() {
  // State Management
  const [activeTab, setActiveTab] = useState("dashboard");
  const [inventory, setInventory] = useState([]);
  const [transactions, setTransactions] = useState([]);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [transactionType, setTransactionType] = useState("in"); // 'in' or 'out'

  // Load data from LocalStorage on mount
  useEffect(() => {
    const savedInventory = localStorage.getItem("vaxstock_inventory");
    const savedTransactions = localStorage.getItem("vaxstock_transactions");

    if (savedInventory) {
      setInventory(JSON.parse(savedInventory));
    } else {
      setInventory(INITIAL_INVENTORY);
      localStorage.setItem(
        "vaxstock_inventory",
        JSON.stringify(INITIAL_INVENTORY)
      );
    }

    if (savedTransactions) {
      setTransactions(JSON.parse(savedTransactions));
    } else {
      setTransactions(INITIAL_TRANSACTIONS);
      localStorage.setItem(
        "vaxstock_transactions",
        JSON.stringify(INITIAL_TRANSACTIONS)
      );
    }
  }, []);

  // Save to LocalStorage whenever data changes
  useEffect(() => {
    if (inventory.length > 0)
      localStorage.setItem("vaxstock_inventory", JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    if (transactions.length > 0)
      localStorage.setItem(
        "vaxstock_transactions",
        JSON.stringify(transactions)
      );
  }, [transactions]);

  const getDaysUntilExpiry = (expiryDate) => {
    const today = new Date();
    const exp = new Date(expiryDate);
    const diffTime = Math.abs(exp - today);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return exp < today ? -diffDays : diffDays;
  };

  // Computed Dashboard Metrics
  const metrics = useMemo(() => {
    const totalVaksin = inventory
      .filter((i) => i.type === "Vaksin")
      .reduce((acc, curr) => acc + curr.quantity, 0);
    const totalBMHP = inventory
      .filter((i) => i.type === "BMHP")
      .reduce((acc, curr) => acc + curr.quantity, 0);
    const lowStock = inventory.filter((i) => i.quantity < 50);
    const expiringSoon = inventory.filter((i) => {
      const days = getDaysUntilExpiry(i.expiry);
      return days >= 0 && days <= 90; // Expiring in 3 months
    });

    const chartData = inventory
      .map((item) => ({
        name: item.name,
        stok: item.quantity,
        tipe: item.type,
      }))
      .sort((a, b) => b.stok - a.stok)
      .slice(0, 7); // Top 7 for chart

    return { totalVaksin, totalBMHP, lowStock, expiringSoon, chartData };
  }, [inventory]);

  const handleAddItem = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const newItem = {
      id: Date.now().toString(),
      name: formData.get("name"),
      type: formData.get("type"),
      batch: formData.get("batch"),
      expiry: formData.get("expiry"),
      quantity: parseInt(formData.get("quantity")),
      unit: formData.get("unit"),
    };
    setInventory([...inventory, newItem]);

    // Auto-create 'in' transaction for initial stock
    const newTx = {
      id: "tx" + Date.now(),
      date: new Date().toISOString().split("T")[0],
      itemId: newItem.id,
      type: "in",
      quantity: newItem.quantity,
      note: "Stok Awal",
    };
    setTransactions([newTx, ...transactions]);
    setShowAddModal(false);
  };

  const handleAddTransaction = (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const itemId = formData.get("itemId");
    const qty = parseInt(formData.get("quantity"));
    const tType = transactionType;

    // Update Inventory
    setInventory((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const newQty =
            tType === "in" ? item.quantity + qty : item.quantity - qty;
          return { ...item, quantity: newQty < 0 ? 0 : newQty };
        }
        return item;
      })
    );

    // Add Transaction
    const newTx = {
      id: "tx" + Date.now(),
      date: formData.get("date"),
      itemId: itemId,
      type: tType,
      quantity: qty,
      note: formData.get("note"),
    };
    setTransactions([newTx, ...transactions]);
    setShowTransactionModal(false);
  };

  const handleDeleteItem = (id) => {
    if (
      window.confirm(
        "Yakin ingin menghapus item ini? Riwayat transaksi terkait akan tetap ada, namun referensi item mungkin hilang."
      )
    ) {
      setInventory(inventory.filter((item) => item.id !== id));
    }
  };

  const renderDashboard = () => (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-blue-100 text-blue-600 rounded-lg">
            <Syringe size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">
              Total Stok Vaksin
            </p>
            <h3 className="text-2xl font-bold text-slate-800">
              {metrics.totalVaksin.toLocaleString()}{" "}
              <span className="text-sm font-normal text-slate-500">
                dosis/vial
              </span>
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-emerald-100 text-emerald-600 rounded-lg">
            <Package size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">
              Total Stok BMHP
            </p>
            <h3 className="text-2xl font-bold text-slate-800">
              {metrics.totalBMHP.toLocaleString()}{" "}
              <span className="text-sm font-normal text-slate-500">item</span>
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-amber-100 text-amber-600 rounded-lg">
            <AlertTriangle size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">
              Stok Menipis (&lt;50)
            </p>
            <h3 className="text-2xl font-bold text-slate-800">
              {metrics.lowStock.length}{" "}
              <span className="text-sm font-normal text-slate-500">item</span>
            </h3>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="p-3 bg-rose-100 text-rose-600 rounded-lg">
            <Calendar size={24} />
          </div>
          <div>
            <p className="text-sm text-slate-500 font-medium">
              ED Dekat (&lt;3 Bln)
            </p>
            <h3 className="text-2xl font-bold text-slate-800">
              {metrics.expiringSoon.length}{" "}
              <span className="text-sm font-normal text-slate-500">item</span>
            </h3>
          </div>
        </div>
      </div>

      {/* Charts & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-bold text-slate-800 mb-4">
            Grafik Ketersediaan Stok Terbanyak
          </h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.chartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#64748b", fontSize: 12 }}
                />
                <RechartsTooltip
                  cursor={{ fill: "#f1f5f9" }}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "none",
                    boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                  }}
                />
                <Bar dataKey="stok" radius={[4, 4, 0, 0]}>
                  {metrics.chartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.tipe === "Vaksin" ? "#0ea5e9" : "#10b981"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center space-x-6 mt-2">
            <div className="flex items-center text-sm text-slate-600">
              <span className="w-3 h-3 rounded-full bg-[#0ea5e9] mr-2"></span>
              Vaksin
            </div>
            <div className="flex items-center text-sm text-slate-600">
              <span className="w-3 h-3 rounded-full bg-[#10b981] mr-2"></span>
              BMHP
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-full max-h-96 overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
              <AlertTriangle className="text-amber-500 mr-2" size={20} />{" "}
              Peringatan Perhatian
            </h3>

            {metrics.expiringSoon.length === 0 &&
              metrics.lowStock.length === 0 && (
                <div className="text-center text-slate-500 py-8">
                  Semua stok aman & tanggal kadaluarsa masih jauh.
                </div>
              )}

            <ul className="space-y-3">
              {metrics.expiringSoon.map((item) => (
                <li
                  key={`exp-${item.id}`}
                  className="p-3 bg-rose-50 border border-rose-100 rounded-lg flex flex-col"
                >
                  <span className="font-semibold text-rose-700">
                    {item.name}
                  </span>
                  <span className="text-sm text-rose-600">
                    ED: {item.expiry} (Sisa {getDaysUntilExpiry(item.expiry)}{" "}
                    hari)
                  </span>
                </li>
              ))}
              {metrics.lowStock.map((item) => (
                <li
                  key={`low-${item.id}`}
                  className="p-3 bg-amber-50 border border-amber-100 rounded-lg flex flex-col"
                >
                  <span className="font-semibold text-amber-700">
                    {item.name}
                  </span>
                  <span className="text-sm text-amber-600">
                    Stok Menipis: {item.quantity} {item.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  const renderInventory = () => {
    const [searchTerm, setSearchTerm] = useState("");
    const [filterType, setFilterType] = useState("All");

    const filteredInventory = inventory.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.batch.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesType = filterType === "All" || item.type === filterType;
      return matchesSearch && matchesType;
    });

    return (
      <div className="space-y-4 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
          <div className="flex flex-1 gap-2 w-full">
            <div className="relative flex-1 max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={18}
              />
              <input
                type="text"
                placeholder="Cari nama atau batch..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="border border-slate-200 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
            >
              <option value="All">Semua Tipe</option>
              <option value="Vaksin">Vaksin</option>
              <option value="BMHP">BMHP</option>
            </select>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors shadow-sm w-full sm:w-auto justify-center"
          >
            <Plus size={18} /> <span>Tambah Baru</span>
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm">
                  <th className="px-6 py-4 font-semibold">Nama Item</th>
                  <th className="px-6 py-4 font-semibold">Kategori</th>
                  <th className="px-6 py-4 font-semibold">No. Batch</th>
                  <th className="px-6 py-4 font-semibold">Exp Date</th>
                  <th className="px-6 py-4 font-semibold text-right">Stok</th>
                  <th className="px-6 py-4 font-semibold text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInventory.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-8 text-slate-500">
                      Tidak ada data ditemukan.
                    </td>
                  </tr>
                ) : (
                  filteredInventory.map((item) => {
                    const daysToExpire = getDaysUntilExpiry(item.expiry);
                    const isExpiring = daysToExpire >= 0 && daysToExpire <= 90;
                    const isExpired = daysToExpire < 0;

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-6 py-4 font-medium text-slate-800">
                          {item.name}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                              item.type === "Vaksin"
                                ? "bg-blue-100 text-blue-700"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            {item.type}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {item.batch}
                        </td>
                        <td className="px-6 py-4">
                          <div
                            className={`text-sm ${
                              isExpired
                                ? "text-rose-600 font-bold"
                                : isExpiring
                                ? "text-amber-600 font-bold"
                                : "text-slate-600"
                            }`}
                          >
                            {item.expiry}
                            {isExpired && (
                              <span className="ml-2 text-xs bg-rose-100 px-2 py-0.5 rounded text-rose-700">
                                Kadaluarsa
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <span
                            className={`font-semibold ${
                              item.quantity < 50
                                ? "text-rose-600"
                                : "text-slate-800"
                            }`}
                          >
                            {item.quantity.toLocaleString()}
                          </span>
                          <span className="text-xs text-slate-500 ml-1">
                            {item.unit}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center flex justify-center space-x-2">
                          <button
                            onClick={() => handleDeleteItem(item.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-colors"
                            title="Hapus Item"
                          >
                            <Trash2 size={18} />
                          </button>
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
    );
  };

  const renderTransactions = () => {
    return (
      <div className="space-y-4 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
          <h2 className="text-lg font-bold text-slate-800 flex items-center">
            <History className="mr-2 text-blue-600" size={20} /> Riwayat
            Transaksi
          </h2>
          <div className="flex space-x-2 w-full sm:w-auto">
            <button
              onClick={() => {
                setTransactionType("in");
                setShowTransactionModal(true);
              }}
              className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 px-4 py-2 rounded-lg transition-colors shadow-sm"
            >
              <ArrowDownRight size={18} /> <span>Penerimaan (In)</span>
            </button>
            <button
              onClick={() => {
                setTransactionType("out");
                setShowTransactionModal(true);
              }}
              className="flex-1 sm:flex-none flex items-center justify-center space-x-2 bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 px-4 py-2 rounded-lg transition-colors shadow-sm"
            >
              <ArrowUpRight size={18} /> <span>Pemakaian (Out)</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 text-sm">
                  <th className="px-6 py-4 font-semibold">Tanggal</th>
                  <th className="px-6 py-4 font-semibold">Jenis</th>
                  <th className="px-6 py-4 font-semibold">Item</th>
                  <th className="px-6 py-4 font-semibold">Keterangan</th>
                  <th className="px-6 py-4 font-semibold text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="text-center py-8 text-slate-500">
                      Belum ada riwayat transaksi.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const item = inventory.find((i) => i.id === tx.itemId) || {
                      name: "Item Terhapus",
                      unit: "",
                    };
                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50 transition-colors"
                      >
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {tx.date}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`flex items-center w-fit px-2.5 py-1 rounded-md text-xs font-medium ${
                              tx.type === "in"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-rose-100 text-rose-700"
                            }`}
                          >
                            {tx.type === "in" ? (
                              <ArrowDownRight size={14} className="mr-1" />
                            ) : (
                              <ArrowUpRight size={14} className="mr-1" />
                            )}
                            {tx.type === "in" ? "Masuk" : "Keluar"}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-medium text-slate-800">
                          {item.name}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">
                          {tx.note}
                        </td>
                        <td
                          className={`px-6 py-4 text-right font-bold ${
                            tx.type === "in"
                              ? "text-emerald-600"
                              : "text-rose-600"
                          }`}
                        >
                          {tx.type === "in" ? "+" : "-"}
                          {tx.quantity.toLocaleString()}{" "}
                          <span className="text-xs font-normal text-slate-500">
                            {item.unit}
                          </span>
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
    );
  };

  const renderModals = () => (
    <>
      {/* Add Item Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-800">
                Tambah Data Baru
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nama Item
                </label>
                <input
                  required
                  name="name"
                  type="text"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Contoh: Vaksin Moderna"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    name="type"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Vaksin">Vaksin</option>
                    <option value="BMHP">BMHP</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Satuan
                  </label>
                  <input
                    required
                    name="unit"
                    type="text"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Vial, Box, Pcs..."
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    No. Batch
                  </label>
                  <input
                    required
                    name="batch"
                    type="text"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Tgl Kadaluarsa
                  </label>
                  <input
                    required
                    name="expiry"
                    type="date"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Stok Awal
                </label>
                <input
                  required
                  name="quantity"
                  type="number"
                  min="0"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="pt-4 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {showTransactionModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div
              className={`flex justify-between items-center p-6 border-b border-slate-100 ${
                transactionType === "in" ? "bg-emerald-50" : "bg-rose-50"
              }`}
            >
              <h3
                className={`text-lg font-bold flex items-center ${
                  transactionType === "in"
                    ? "text-emerald-800"
                    : "text-rose-800"
                }`}
              >
                {transactionType === "in" ? (
                  <ArrowDownRight className="mr-2" />
                ) : (
                  <ArrowUpRight className="mr-2" />
                )}
                Catat {transactionType === "in" ? "Penerimaan" : "Pemakaian"}{" "}
                Barang
              </h3>
              <button
                onClick={() => setShowTransactionModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleAddTransaction} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Pilih Item
                </label>
                <select
                  required
                  name="itemId"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Pilih Vaksin/BMHP --</option>
                  {inventory.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} (Stok: {item.quantity} {item.unit}) - Batch:{" "}
                      {item.batch}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Tanggal
                  </label>
                  <input
                    required
                    name="date"
                    type="date"
                    defaultValue={new Date().toISOString().split("T")[0]}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Jumlah
                  </label>
                  <input
                    required
                    name="quantity"
                    type="number"
                    min="1"
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Keterangan / Tujuan
                </label>
                <textarea
                  required
                  name="note"
                  rows="2"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder={
                    transactionType === "in"
                      ? "Sumber penerimaan..."
                      : "Digunakan untuk..."
                  }
                ></textarea>
              </div>
              <div className="pt-4 flex space-x-3">
                <button
                  type="button"
                  onClick={() => setShowTransactionModal(false)}
                  className="flex-1 py-2 px-4 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className={`flex-1 py-2 px-4 text-white rounded-lg transition-colors ${
                    transactionType === "in"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-[#f8fafc] flex flex-col md:flex-row font-sans">
      {/* Sidebar Desktop & Topbar Mobile */}
      <aside className="w-full md:w-64 bg-white border-r border-slate-200 flex-shrink-0 flex flex-col z-10 sticky top-0 md:h-screen shadow-sm md:shadow-none">
        <div className="p-6 border-b border-slate-100 flex items-center space-x-3">
          <div className="bg-blue-600 p-2 rounded-lg shadow-sm">
            <Syringe className="text-white" size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-800 leading-tight">
              VaxStock
            </h1>
            <p className="text-xs text-slate-500">Inventory System Gratis</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-4 flex md:flex-col overflow-x-auto md:overflow-visible gap-2">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`flex items-center px-4 py-3 rounded-xl transition-all whitespace-nowrap ${
              activeTab === "dashboard"
                ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <LayoutDashboard size={20} className="mr-3" /> Dashboard
          </button>
          <button
            onClick={() => setActiveTab("inventory")}
            className={`flex items-center px-4 py-3 rounded-xl transition-all whitespace-nowrap ${
              activeTab === "inventory"
                ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <Package size={20} className="mr-3" /> Inventaris Barang
          </button>
          <button
            onClick={() => setActiveTab("transactions")}
            className={`flex items-center px-4 py-3 rounded-xl transition-all whitespace-nowrap ${
              activeTab === "transactions"
                ? "bg-blue-50 text-blue-700 font-semibold shadow-sm"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <History size={20} className="mr-3" /> Transaksi Keluar/Masuk
          </button>
        </nav>

        <div className="p-4 border-t border-slate-100 hidden md:block">
          <div className="bg-blue-50 rounded-xl p-4 text-center">
            <p className="text-xs text-blue-600 font-medium">VaxStock v1.0</p>
            <p className="text-[10px] text-blue-400 mt-1">
              Data tersimpan aman di browser Anda (Local Storage).
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto w-full max-w-[100vw]">
        <header className="mb-8">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-800">
            {activeTab === "dashboard" && "Dashboard Overview"}
            {activeTab === "inventory" && "Manajemen Inventaris"}
            {activeTab === "transactions" && "Riwayat Transaksi"}
          </h2>
          <p className="text-slate-500 mt-1">
            {activeTab === "dashboard" &&
              "Ringkasan stok Vaksin dan BMHP fasyankes Anda hari ini."}
            {activeTab === "inventory" &&
              "Kelola daftar barang, pantau tanggal kadaluarsa dan nomor batch."}
            {activeTab === "transactions" &&
              "Catat setiap penerimaan dan pemakaian barang untuk akurasi stok."}
          </p>
        </header>

        {activeTab === "dashboard" && renderDashboard()}
        {activeTab === "inventory" && renderInventory()}
        {activeTab === "transactions" && renderTransactions()}
      </main>

      {renderModals()}
    </div>
  );
}
