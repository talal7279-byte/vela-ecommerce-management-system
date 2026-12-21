"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Eye } from "lucide-react";
import { Customer, Order } from "@/types";
import { formatCurrency, formatDate } from "@/lib/format";
import { Badge, Button, Input, Modal, PageLoader, Select } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminCustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState({
    CUST_FNAME: "",
    CUST_LNAME: "",
    CUST_PHONE: "",
    CUST_ROLE: "customer",
    CUST_IS_ACTIVE: true,
  });
  const [ordersModal, setOrdersModal] = useState<{ customer: Customer; orders: Order[] } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers", { cache: "no-store" });
      const data = await res.json();
      setCustomers(data.customers || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const openEdit = (c: Customer) => {
    setEditing(c);
    setForm({
      CUST_FNAME: c.CUST_FNAME,
      CUST_LNAME: c.CUST_LNAME,
      CUST_PHONE: c.CUST_PHONE || "",
      CUST_ROLE: c.CUST_ROLE,
      CUST_IS_ACTIVE: Boolean(c.CUST_IS_ACTIVE),
    });
  };

  const viewOrders = async (c: Customer) => {
    const res = await fetch(`/api/admin/customers/${c.CUSTOMER_ID}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setOrdersModal({ customer: c, orders: data.orders || [] });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const res = await fetch(`/api/admin/customers/${editing.CUSTOMER_ID}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || "Update failed.", "error");
      return;
    }
    showToast("Customer account updated.", "success");
    setEditing(null);
    await load();
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink">Customers</h1>
        <p className="text-sm text-muted">Manage customer profiles, roles, account status, and order history.</p>
      </div>

      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Orders</th>
                <th className="px-4 py-3 font-medium text-right">Total Spent</th>
                <th className="px-6 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {customers.map((c) => (
                <tr key={c.CUSTOMER_ID} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5">
                    <p className="font-semibold text-ink">
                      {c.CUST_FNAME} {c.CUST_LNAME}
                    </p>
                    <p className="text-xs text-muted">{c.CUST_EMAIL}</p>
                  </td>
                  <td className="px-4 py-3.5 text-muted">{c.CUST_PHONE || "—"}</td>
                  <td className="px-4 py-3.5">
                    <Badge status={c.CUST_ROLE === "admin" ? "confirmed" : "draft"} label={c.CUST_ROLE} />
                  </td>
                  <td className="px-4 py-3.5">
                    <Badge status={c.CUST_IS_ACTIVE ? "active" : "archived"} label={c.CUST_IS_ACTIVE ? "Active" : "Disabled"} />
                  </td>
                  <td className="px-4 py-3.5 text-right tabular-nums">{c.order_count ?? 0}</td>
                  <td className="px-4 py-3.5 text-right font-semibold tabular-nums">
                    {formatCurrency(c.total_spent)}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <button onClick={() => viewOrders(c)} className="p-1.5 rounded-lg text-muted hover:text-brand-700" title="View orders">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-muted hover:text-ink" title="Edit customer">
                      <Pencil className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Edit Customer Account">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First Name" required value={form.CUST_FNAME} onChange={(e) => setForm({ ...form, CUST_FNAME: e.target.value })} />
            <Input label="Last Name" required value={form.CUST_LNAME} onChange={(e) => setForm({ ...form, CUST_LNAME: e.target.value })} />
          </div>
          <Input label="Phone" value={form.CUST_PHONE} onChange={(e) => setForm({ ...form, CUST_PHONE: e.target.value })} />
          <Select label="Role" value={form.CUST_ROLE} onChange={(e) => setForm({ ...form, CUST_ROLE: e.target.value })}>
            <option value="customer">Customer</option>
            <option value="admin">Admin</option>
          </Select>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.CUST_IS_ACTIVE} onChange={(e) => setForm({ ...form, CUST_IS_ACTIVE: e.target.checked })} />
            Account Active
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={ordersModal !== null}
        onClose={() => setOrdersModal(null)}
        title={ordersModal ? `Orders — ${ordersModal.customer.CUST_FNAME} ${ordersModal.customer.CUST_LNAME}` : ""}
      >
        {ordersModal && ordersModal.orders.length === 0 ? (
          <p className="text-sm text-muted py-4">This customer has not placed any orders yet.</p>
        ) : (
          <div className="divide-y divide-line">
            {ordersModal?.orders.map((o) => (
              <Link
                key={o.ORDER_ID}
                href={`/admin/orders/${o.ORDER_ID}`}
                className="flex items-center justify-between py-3 hover:text-brand-700"
              >
                <div>
                  <span className="font-mono font-semibold text-sm">#{o.ORDER_ID}</span>
                  <span className="text-xs text-muted ml-2">{formatDate(o.ORD_DATE)}</span>
                  <div className="mt-1"><Badge status={o.ORD_STATUS} /></div>
                </div>
                <span className="font-semibold tabular-nums">{formatCurrency(o.ORD_TOTAL)}</span>
              </Link>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
