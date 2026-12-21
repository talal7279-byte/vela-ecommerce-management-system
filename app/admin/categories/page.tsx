"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Category } from "@/types";
import { slugify } from "@/lib/format";
import { Badge, Button, ConfirmDialog, Input, Modal, PageLoader, Textarea } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [form, setForm] = useState({ CAT_NAME: "", CAT_SLUG: "", CAT_DESC: "", CAT_ACTIVE: true });
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const data = await res.json();
      setCategories(data.categories || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ CAT_NAME: "", CAT_SLUG: "", CAT_DESC: "", CAT_ACTIVE: true });
    setModalOpen(true);
  };

  const openEdit = (c: Category) => {
    setEditing(c);
    setForm({
      CAT_NAME: c.CAT_NAME,
      CAT_SLUG: c.CAT_SLUG,
      CAT_DESC: c.CAT_DESC || "",
      CAT_ACTIVE: Boolean(c.CAT_ACTIVE),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/categories/${editing.CATEGORY_ID}` : "/api/categories";
    const method = editing ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Failed to save category.", "error");
      return;
    }
    showToast(editing ? "Category updated." : "Category created.", "success");
    setModalOpen(false);
    await load();
  };

  const toggleActive = async (c: Category) => {
    const res = await fetch(`/api/categories/${c.CATEGORY_ID}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        CAT_NAME: c.CAT_NAME,
        CAT_SLUG: c.CAT_SLUG,
        CAT_DESC: c.CAT_DESC,
        CAT_ACTIVE: c.CAT_ACTIVE ? 0 : 1,
      }),
    });
    if (res.ok) {
      showToast("Category status toggled.", "success");
      await load();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const res = await fetch(`/api/categories/${deleteTarget.CATEGORY_ID}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Cannot delete category.", "error");
    else {
      showToast("Category deleted.", "success");
      await load();
    }
    setDeleteTarget(null);
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Categories</h1>
          <p className="text-sm text-muted">Organize catalog taxonomy, slugs, and storefront visibility.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Category
        </Button>
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
              <th className="px-6 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Slug</th>
              <th className="px-4 py-3 font-medium text-right">Products</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-6 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {categories.map((c) => (
              <tr key={c.CATEGORY_ID} className="hover:bg-canvas/40">
                <td className="px-6 py-3.5">
                  <p className="font-semibold text-ink">{c.CAT_NAME}</p>
                  <p className="text-xs text-muted line-clamp-1">{c.CAT_DESC}</p>
                </td>
                <td className="px-4 py-3.5 font-mono text-xs text-muted">{c.CAT_SLUG}</td>
                <td className="px-4 py-3.5 text-right tabular-nums">{c.product_count ?? 0}</td>
                <td className="px-4 py-3.5">
                  <button onClick={() => toggleActive(c)}>
                    <Badge status={c.CAT_ACTIVE ? "active" : "draft"} label={c.CAT_ACTIVE ? "Active" : "Inactive"} />
                  </button>
                </td>
                <td className="px-6 py-3.5 text-right">
                  <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-muted hover:text-ink">
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-muted hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? "Edit Category" : "New Category"}>
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category Name"
            required
            value={form.CAT_NAME}
            onChange={(e) =>
              setForm({
                ...form,
                CAT_NAME: e.target.value,
                CAT_SLUG: editing ? form.CAT_SLUG : slugify(e.target.value),
              })
            }
          />
          <Input
            label="Slug"
            required
            value={form.CAT_SLUG}
            onChange={(e) => setForm({ ...form, CAT_SLUG: slugify(e.target.value) })}
          />
          <Textarea
            label="Description"
            rows={3}
            value={form.CAT_DESC}
            onChange={(e) => setForm({ ...form, CAT_DESC: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={form.CAT_ACTIVE}
              onChange={(e) => setForm({ ...form, CAT_ACTIVE: e.target.checked })}
            />
            Active on storefront
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Category"
        message={`Delete "${deleteTarget?.CAT_NAME}"? Categories containing products cannot be deleted.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
