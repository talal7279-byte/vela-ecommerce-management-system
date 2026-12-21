"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, MapPin } from "lucide-react";
import { Address } from "@/types";
import { useToast } from "@/hooks/useToast";
import { Button, ConfirmDialog, EmptyState, Input, Modal, PageLoader, Select } from "@/components/ui";

const EMPTY_FORM = {
  ADDR_LINE1: "",
  ADDR_CITY: "",
  ADDR_STATE: "",
  ADDR_POSTAL: "",
  ADDR_TYPE: "shipping",
};

export default function AddressesPage() {
  const { showToast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Address | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/addresses", { cache: "no-store" });
      const data = await res.json();
      setAddresses(data.addresses || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (addr: Address) => {
    setEditing(addr);
    setForm({
      ADDR_LINE1: addr.ADDR_LINE1,
      ADDR_CITY: addr.ADDR_CITY,
      ADDR_STATE: addr.ADDR_STATE,
      ADDR_POSTAL: addr.ADDR_POSTAL,
      ADDR_TYPE: addr.ADDR_TYPE,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const url = editing ? `/api/addresses/${editing.ADDRESS_ID}` : "/api/addresses";
      const method = editing ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save address.", "error");
        return;
      }
      showToast(editing ? "Address updated." : "Address saved.", "success");
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const res = await fetch(`/api/addresses/${deleteId}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Cannot remove address.", "error");
    } else {
      showToast("Address removed.", "success");
      await load();
    }
    setDeleteId(null);
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Saved Addresses</h1>
          <p className="text-sm text-muted">Manage multiple shipping and billing destinations.</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Address
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white">
          <EmptyState
            icon={<MapPin className="h-6 w-6" />}
            title="No addresses saved"
            description="Add a shipping address for faster checkout."
            action={<Button onClick={openCreate}>Add Your First Address</Button>}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((a) => (
            <div key={a.ADDRESS_ID} className="rounded-2xl border border-line bg-white p-5 space-y-3">
              <div className="flex items-start justify-between">
                <span className="inline-flex rounded-full bg-brand-50 text-brand-700 border border-brand-200 px-2.5 py-0.5 text-[11px] font-medium capitalize">
                  {a.ADDR_TYPE}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => openEdit(a)}
                    className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-canvas"
                    aria-label="Edit address"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteId(a.ADDRESS_ID)}
                    className="p-1.5 rounded-lg text-muted hover:text-rose-600 hover:bg-rose-50"
                    aria-label="Delete address"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="text-sm">
                <p className="font-semibold text-ink">{a.ADDR_LINE1}</p>
                <p className="text-muted mt-0.5">
                  {a.ADDR_CITY}, {a.ADDR_STATE} {a.ADDR_POSTAL}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Address" : "New Address"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Street Address"
            required
            value={form.ADDR_LINE1}
            onChange={(e) => setForm({ ...form, ADDR_LINE1: e.target.value })}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="City"
              required
              value={form.ADDR_CITY}
              onChange={(e) => setForm({ ...form, ADDR_CITY: e.target.value })}
            />
            <Input
              label="State / Province"
              required
              value={form.ADDR_STATE}
              onChange={(e) => setForm({ ...form, ADDR_STATE: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Postal Code"
              required
              value={form.ADDR_POSTAL}
              onChange={(e) => setForm({ ...form, ADDR_POSTAL: e.target.value })}
            />
            <Select
              label="Type"
              value={form.ADDR_TYPE}
              onChange={(e) => setForm({ ...form, ADDR_TYPE: e.target.value })}
            >
              <option value="shipping">Shipping</option>
              <option value="billing">Billing</option>
              <option value="both">Both</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" type="button" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteId !== null}
        title="Delete Address"
        message="Are you sure you want to remove this address? Addresses tied to existing orders cannot be deleted."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
