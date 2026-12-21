"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Link2, Star } from "lucide-react";
import { Product, ProductSupplier, Supplier } from "@/types";
import { formatCurrency } from "@/lib/format";
import { Button, ConfirmDialog, Input, Modal, PageLoader, Select } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

const EMPTY_SUP = { SUP_NAME: "", SUP_CONTACT: "", SUP_EMAIL: "", SUP_PHONE: "", SUP_COUNTRY: "" };

export default function AdminSuppliersPage() {
  const { showToast } = useToast();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [links, setLinks] = useState<ProductSupplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [supModal, setSupModal] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);
  const [supForm, setSupForm] = useState(EMPTY_SUP);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const [linkModal, setLinkModal] = useState(false);
  const [linkForm, setLinkForm] = useState({
    PRODUCT_ID: "1",
    SUPPLIER_ID: "1",
    PS_COST: "0",
    PS_LEAD_DAYS: "7",
    PS_MIN_ORDER: "10",
    PS_PREFERRED: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.all([
        fetch("/api/admin/suppliers", { cache: "no-store" }),
        fetch("/api/products?includeAll=1&limit=100", { cache: "no-store" }),
      ]);
      const sData = await sRes.json();
      const pData = await pRes.json();
      setSuppliers(sData.suppliers || []);
      setLinks(sData.links || []);
      setProducts(pData.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const saveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/admin/suppliers/${editing.SUPPLIER_ID}` : "/api/admin/suppliers";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(supForm),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to save supplier.", "error");
    else {
      showToast(editing ? "Supplier updated." : "Supplier added.", "success");
      setSupModal(false);
      await load();
    }
  };

  const deleteSupplier = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/admin/suppliers/${deleteTarget.SUPPLIER_ID}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Supplier deleted.", "success");
      await load();
    }
    setDeleteTarget(null);
  };

  const saveLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/product-suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        PRODUCT_ID: Number(linkForm.PRODUCT_ID),
        SUPPLIER_ID: Number(linkForm.SUPPLIER_ID),
        PS_COST: Number(linkForm.PS_COST),
        PS_LEAD_DAYS: Number(linkForm.PS_LEAD_DAYS),
        PS_MIN_ORDER: Number(linkForm.PS_MIN_ORDER),
        PS_PREFERRED: linkForm.PS_PREFERRED,
      }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to link supplier.", "error");
    else {
      showToast("Product-supplier mapping saved.", "success");
      setLinkModal(false);
      await load();
    }
  };

  const removeLink = async (productId: number, supplierId: number) => {
    await fetch(`/api/admin/product-suppliers?productId=${productId}&supplierId=${supplierId}`, {
      method: "DELETE",
    });
    showToast("Link removed.", "success");
    await load();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Suppliers &amp; Sourcing</h1>
          <p className="text-sm text-muted">
            Manage vendor relationships, wholesale cost, lead days, MOQ, and preferred flags.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setLinkForm({
                PRODUCT_ID: String(products[0]?.PRODUCT_ID || 1),
                SUPPLIER_ID: String(suppliers[0]?.SUPPLIER_ID || 1),
                PS_COST: "25",
                PS_LEAD_DAYS: "10",
                PS_MIN_ORDER: "10",
                PS_PREFERRED: true,
              });
              setLinkModal(true);
            }}
          >
            <Link2 className="h-4 w-4" /> Link Product
          </Button>
          <Button
            onClick={() => {
              setEditing(null);
              setSupForm(EMPTY_SUP);
              setSupModal(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add Supplier
          </Button>
        </div>
      </div>

      {/* Suppliers Table */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-line font-semibold text-sm">Suppliers</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Supplier</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Country</th>
                <th className="px-4 py-3 font-medium text-right">Products</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {suppliers.map((s) => (
                <tr key={s.SUPPLIER_ID} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-ink">{s.SUP_NAME}</p>
                    <p className="text-xs text-muted">{s.SUP_EMAIL || "—"}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-ink">{s.SUP_CONTACT || "—"}</p>
                    <p className="text-xs text-muted">{s.SUP_PHONE || ""}</p>
                  </td>
                  <td className="px-4 py-3.5 text-muted">{s.SUP_COUNTRY || "—"}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{s.product_count ?? 0}</td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => {
                        setEditing(s);
                        setSupForm({
                          SUP_NAME: s.SUP_NAME,
                          SUP_CONTACT: s.SUP_CONTACT || "",
                          SUP_EMAIL: s.SUP_EMAIL || "",
                          SUP_PHONE: s.SUP_PHONE || "",
                          SUP_COUNTRY: s.SUP_COUNTRY || "",
                        });
                        setSupModal(true);
                      }}
                      className="p-1.5 rounded-lg text-muted hover:text-ink"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(s)}
                      className="p-1.5 rounded-lg text-muted hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product-Supplier Matrix */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-line font-semibold text-sm">
          Product–Supplier Sourcing Matrix
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">Supplier</th>
                <th className="px-4 py-3 font-medium text-right">Cost</th>
                <th className="px-4 py-3 font-medium text-right">Lead Days</th>
                <th className="px-4 py-3 font-medium text-right">Min Order</th>
                <th className="px-4 py-3 font-medium">Preferred</th>
                <th className="px-6 py-3 font-medium text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {links.map((l) => (
                <tr key={`${l.PRODUCT_ID}-${l.SUPPLIER_ID}`} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5 font-medium text-ink">{l.PROD_NAME}</td>
                  <td className="px-4 py-3.5 text-muted">{l.SUP_NAME}</td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums">{formatCurrency(l.PS_COST)}</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{l.PS_LEAD_DAYS}d</td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{l.PS_MIN_ORDER}</td>
                  <td className="px-4 py-3.5">
                    {Boolean(l.PS_PREFERRED) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-[11px] font-medium text-brand-700">
                        <Star className="h-3 w-3 fill-brand-600" /> Preferred
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button
                      onClick={() => removeLink(l.PRODUCT_ID, l.SUPPLIER_ID)}
                      className="p-1.5 rounded-lg text-muted hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={supModal} onClose={() => setSupModal(false)} title={editing ? "Edit Supplier" : "New Supplier"}>
        <form onSubmit={saveSupplier} className="space-y-4">
          <Input label="Supplier Name" required value={supForm.SUP_NAME} onChange={(e) => setSupForm({ ...supForm, SUP_NAME: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Contact Person" value={supForm.SUP_CONTACT} onChange={(e) => setSupForm({ ...supForm, SUP_CONTACT: e.target.value })} />
            <Input label="Country" value={supForm.SUP_COUNTRY} onChange={(e) => setSupForm({ ...supForm, SUP_COUNTRY: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Email" type="email" value={supForm.SUP_EMAIL} onChange={(e) => setSupForm({ ...supForm, SUP_EMAIL: e.target.value })} />
            <Input label="Phone" value={supForm.SUP_PHONE} onChange={(e) => setSupForm({ ...supForm, SUP_PHONE: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setSupModal(false)}>Cancel</Button>
            <Button type="submit">Save Supplier</Button>
          </div>
        </form>
      </Modal>

      <Modal open={linkModal} onClose={() => setLinkModal(false)} title="Link Product to Supplier">
        <form onSubmit={saveLink} className="space-y-4">
          <Select label="Product" value={linkForm.PRODUCT_ID} onChange={(e) => setLinkForm({ ...linkForm, PRODUCT_ID: e.target.value })}>
            {products.map((p) => (
              <option key={p.PRODUCT_ID} value={p.PRODUCT_ID}>{p.PROD_NAME}</option>
            ))}
          </Select>
          <Select label="Supplier" value={linkForm.SUPPLIER_ID} onChange={(e) => setLinkForm({ ...linkForm, SUPPLIER_ID: e.target.value })}>
            {suppliers.map((s) => (
              <option key={s.SUPPLIER_ID} value={s.SUPPLIER_ID}>{s.SUP_NAME}</option>
            ))}
          </Select>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Cost ($)" type="number" step="0.01" min="0" required value={linkForm.PS_COST} onChange={(e) => setLinkForm({ ...linkForm, PS_COST: e.target.value })} />
            <Input label="Lead Days" type="number" min="0" required value={linkForm.PS_LEAD_DAYS} onChange={(e) => setLinkForm({ ...linkForm, PS_LEAD_DAYS: e.target.value })} />
            <Input label="Min Order" type="number" min="1" required value={linkForm.PS_MIN_ORDER} onChange={(e) => setLinkForm({ ...linkForm, PS_MIN_ORDER: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={linkForm.PS_PREFERRED} onChange={(e) => setLinkForm({ ...linkForm, PS_PREFERRED: e.target.checked })} />
            Mark as preferred supplier for this product
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setLinkModal(false)}>Cancel</Button>
            <Button type="submit">Save Link</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Supplier"
        message={`Delete "${deleteTarget?.SUP_NAME}"?`}
        onConfirm={deleteSupplier}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
