"use client";

import React, { useEffect, useState } from "react";
import { Plus, AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react";
import { InventoryRecord, Product, Warehouse } from "@/types";
import { formatDateTime } from "@/lib/format";
import { Button, Input, Modal, PageLoader, Select } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminInventoryPage() {
  const { showToast } = useToast();
  const [inventory, setInventory] = useState<InventoryRecord[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouseFilter, setWarehouseFilter] = useState("");
  const [lowOnly, setLowOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    WAREHOUSE_ID: "1",
    PRODUCT_ID: "1",
    INV_QTY: "0",
    INV_REORDER_LVL: "10",
    INV_BIN: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (warehouseFilter) qs.set("warehouseId", warehouseFilter);
      if (lowOnly) qs.set("lowStock", "1");
      const [iRes, wRes, pRes] = await Promise.all([
        fetch(`/api/admin/inventory?${qs.toString()}`, { cache: "no-store" }),
        fetch("/api/admin/warehouses", { cache: "no-store" }),
        fetch("/api/products?includeAll=1&limit=100", { cache: "no-store" }),
      ]);
      const iData = await iRes.json();
      const wData = await wRes.json();
      const pData = await pRes.json();
      setInventory(iData.inventory || []);
      setWarehouses(wData.warehouses || []);
      setProducts(pData.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warehouseFilter, lowOnly]);

  const openStockCount = (rec?: InventoryRecord) => {
    if (rec) {
      setForm({
        WAREHOUSE_ID: String(rec.WAREHOUSE_ID),
        PRODUCT_ID: String(rec.PRODUCT_ID),
        INV_QTY: String(rec.INV_QTY),
        INV_REORDER_LVL: String(rec.INV_REORDER_LVL),
        INV_BIN: rec.INV_BIN || "",
      });
    } else {
      setForm({
        WAREHOUSE_ID: String(warehouses[0]?.WAREHOUSE_ID || 1),
        PRODUCT_ID: String(products[0]?.PRODUCT_ID || 1),
        INV_QTY: "25",
        INV_REORDER_LVL: "10",
        INV_BIN: "A-01-01",
      });
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/inventory", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        WAREHOUSE_ID: Number(form.WAREHOUSE_ID),
        PRODUCT_ID: Number(form.PRODUCT_ID),
        INV_QTY: Number(form.INV_QTY),
        INV_REORDER_LVL: Number(form.INV_REORDER_LVL),
        INV_BIN: form.INV_BIN,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to update inventory.", "error");
    else {
      showToast("Stock count recorded and timestamp updated.", "success");
      setModalOpen(false);
      await load();
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Inventory</h1>
          <p className="text-sm text-muted">
            Track warehouse quantities, reorder levels, storage bins, and last stock counts.
          </p>
        </div>
        <Button onClick={() => openStockCount()}>
          <Plus className="h-4 w-4" /> Record Stock Entry
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={warehouseFilter}
          onChange={(e) => setWarehouseFilter(e.target.value)}
          className="rounded-lg border border-line bg-white px-3 py-2 text-sm"
        >
          <option value="">All Warehouses</option>
          {warehouses.map((w) => (
            <option key={w.WAREHOUSE_ID} value={w.WAREHOUSE_ID}>
              {w.WH_NAME} ({w.WH_CITY})
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={lowOnly}
            onChange={(e) => setLowOnly(e.target.checked)}
            className="rounded text-amber-600"
          />
          Low stock only
        </label>
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Warehouse</th>
                <th className="px-4 py-3 font-medium">Bin</th>
                <th className="px-4 py-3 font-medium text-right">Qty</th>
                <th className="px-4 py-3 font-medium text-right">Reorder Lvl</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Last Count</th>
                <th className="px-6 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {inventory.map((rec) => (
                <tr key={`${rec.WAREHOUSE_ID}-${rec.PRODUCT_ID}`} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-ink">{rec.PROD_NAME}</p>
                    <p className="text-xs font-mono text-muted">{rec.PROD_SKU}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-ink">{rec.WH_NAME}</p>
                    <p className="text-xs text-muted">{rec.WH_CITY}</p>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs">{rec.INV_BIN || "—"}</td>
                  <td className="px-4 py-3.5 text-right font-bold tabular-nums">{rec.INV_QTY}</td>
                  <td className="px-4 py-3.5 text-right text-muted tabular-nums">{rec.INV_REORDER_LVL}</td>
                  <td className="px-4 py-3.5">
                    {rec.is_low_stock ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                        <AlertTriangle className="h-3 w-3" /> Low Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
                        <CheckCircle2 className="h-3 w-3" /> Healthy
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">{formatDateTime(rec.INV_LAST_COUNT)}</td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => openStockCount(rec)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                    >
                      <ClipboardCheck className="h-3.5 w-3.5" /> Count / Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Stock Count">
        <form onSubmit={handleSave} className="space-y-4">
          <Select label="Warehouse" value={form.WAREHOUSE_ID} onChange={(e) => setForm({ ...form, WAREHOUSE_ID: e.target.value })}>
            {warehouses.map((w) => (
              <option key={w.WAREHOUSE_ID} value={w.WAREHOUSE_ID}>{w.WH_NAME} — {w.WH_CITY}</option>
            ))}
          </Select>
          <Select label="Product" value={form.PRODUCT_ID} onChange={(e) => setForm({ ...form, PRODUCT_ID: e.target.value })}>
            {products.map((p) => (
              <option key={p.PRODUCT_ID} value={p.PRODUCT_ID}>{p.PROD_NAME} ({p.PROD_SKU})</option>
            ))}
          </Select>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Quantity" type="number" min="0" required value={form.INV_QTY} onChange={(e) => setForm({ ...form, INV_QTY: e.target.value })} />
            <Input label="Reorder Level" type="number" min="0" required value={form.INV_REORDER_LVL} onChange={(e) => setForm({ ...form, INV_REORDER_LVL: e.target.value })} />
            <Input label="Bin Code" value={form.INV_BIN} onChange={(e) => setForm({ ...form, INV_BIN: e.target.value })} placeholder="A-01-02" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Stock Count</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
