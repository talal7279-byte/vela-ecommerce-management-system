"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Upload, Search } from "lucide-react";
import { Category, Product } from "@/types";
import { PRODUCT_STATUSES } from "@/lib/constants";
import { formatCurrency } from "@/lib/format";
import {
  Badge,
  Button,
  ConfirmDialog,
  Input,
  Modal,
  PageLoader,
  Select,
  Textarea,
} from "@/components/ui";
import { useToast } from "@/hooks/useToast";

const EMPTY_PRODUCT = {
  PROD_NAME: "",
  PROD_SKU: "",
  PROD_DESC: "",
  PROD_IMAGE_URL: "/images/prod-headphones.svg",
  PROD_PRICE: "0",
  PROD_STATUS: "active",
  PROD_FEATURED: false,
  CATEGORY_ID: "1",
};

export default function AdminProductsPage() {
  const { showToast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState(EMPTY_PRODUCT);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [pRes, cRes] = await Promise.all([
        fetch("/api/products?includeAll=1&limit=100", { cache: "no-store" }),
        fetch("/api/categories", { cache: "no-store" }),
      ]);
      const pData = await pRes.json();
      const cData = await cRes.json();
      setProducts(pData.products || []);
      setCategories(cData.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_PRODUCT,
      CATEGORY_ID: String(categories[0]?.CATEGORY_ID || 1),
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({
      PROD_NAME: p.PROD_NAME,
      PROD_SKU: p.PROD_SKU,
      PROD_DESC: p.PROD_DESC || "",
      PROD_IMAGE_URL: p.PROD_IMAGE_URL || "",
      PROD_PRICE: String(p.PROD_PRICE),
      PROD_STATUS: p.PROD_STATUS,
      PROD_FEATURED: Boolean(p.PROD_FEATURED),
      CATEGORY_ID: String(p.CATEGORY_ID),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Upload failed.", "error");
        return;
      }
      setForm((prev) => ({ ...prev, PROD_IMAGE_URL: data.url }));
      showToast("Image uploaded.", "success");
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/products/${editing.PRODUCT_ID}` : "/api/products";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          PROD_PRICE: Number(form.PROD_PRICE),
          CATEGORY_ID: Number(form.CATEGORY_ID),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Could not save product.", "error");
        return;
      }
      showToast(editing ? "Product updated." : "Product created.", "success");
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/products/${deleteTarget.PRODUCT_ID}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Could not delete product.", "error");
    } else {
      showToast("Product deleted.", "success");
      await load();
    }
    setDeleteTarget(null);
  };

  const filtered = products.filter(
    (p) =>
      p.PROD_NAME.toLowerCase().includes(search.toLowerCase()) ||
      p.PROD_SKU.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Products</h1>
          <p className="text-sm text-muted">Add, edit, price, upload images, and manage catalog status.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Product
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="h-4 w-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search product or SKU..."
          className="w-full rounded-lg border border-line bg-white pl-9 pr-3 py-2 text-sm"
        />
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-4 py-3 font-medium">SKU</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium text-right">Price</th>
                <th className="px-4 py-3 font-medium text-right">Stock</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((p) => (
                <tr key={p.PRODUCT_ID} className="hover:bg-canvas/40">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={p.PROD_IMAGE_URL || "/images/prod-headphones.svg"}
                        alt={p.PROD_NAME}
                        className="h-10 w-10 rounded-lg border border-line object-cover bg-[#EFECE6]"
                      />
                      <div>
                        <p className="font-semibold text-ink">{p.PROD_NAME}</p>
                        {Boolean(p.PROD_FEATURED) && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-700">
                            Featured
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-muted">{p.PROD_SKU}</td>
                  <td className="px-4 py-3.5 text-muted">{p.CAT_NAME}</td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                    {formatCurrency(p.PROD_PRICE)}
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">
                    <span className={Number(p.stock_qty) <= 10 ? "text-amber-700 font-semibold" : "text-ink"}>
                      {p.stock_qty ?? 0}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge status={p.PROD_STATUS} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-canvas"
                        aria-label="Edit product"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(p)}
                        className="p-1.5 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50"
                        aria-label="Delete product"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Product" : "Create Product"}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Product Name"
              required
              value={form.PROD_NAME}
              onChange={(e) => setForm({ ...form, PROD_NAME: e.target.value })}
            />
            <Input
              label="SKU"
              required
              value={form.PROD_SKU}
              onChange={(e) => setForm({ ...form, PROD_SKU: e.target.value })}
              placeholder="AUD-NEW-013"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Price (USD)"
              type="number"
              step="0.01"
              min="0"
              required
              value={form.PROD_PRICE}
              onChange={(e) => setForm({ ...form, PROD_PRICE: e.target.value })}
            />
            <Select
              label="Category"
              value={form.CATEGORY_ID}
              onChange={(e) => setForm({ ...form, CATEGORY_ID: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c.CATEGORY_ID} value={c.CATEGORY_ID}>
                  {c.CAT_NAME}
                </option>
              ))}
            </Select>
            <Select
              label="Status"
              value={form.PROD_STATUS}
              onChange={(e) => setForm({ ...form, PROD_STATUS: e.target.value })}
            >
              {PRODUCT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Input
              label="Product Image URL"
              value={form.PROD_IMAGE_URL}
              onChange={(e) => setForm({ ...form, PROD_IMAGE_URL: e.target.value })}
              placeholder="/uploads/... or /images/..."
            />
            <label className="inline-flex items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-1.5 text-xs font-medium text-ink hover:bg-zinc-100 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Image File (PNG/JPG/WebP)"}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="hidden"
                onChange={handleImageUpload}
              />
            </label>
          </div>

          <Textarea
            label="Description"
            rows={3}
            value={form.PROD_DESC}
            onChange={(e) => setForm({ ...form, PROD_DESC: e.target.value })}
          />

          <label className="flex items-center gap-2 text-sm text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={form.PROD_FEATURED}
              onChange={(e) => setForm({ ...form, PROD_FEATURED: e.target.checked })}
              className="rounded text-brand-600"
            />
            Feature this product on the homepage
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? "Save Changes" : "Create Product"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Product"
        message={`Delete "${deleteTarget?.PROD_NAME}"? Products referenced by existing orders cannot be deleted (archive them instead).`}
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
