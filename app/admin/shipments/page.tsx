"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { Carrier, Shipment } from "@/types";
import { SHIPMENT_STATUSES } from "@/lib/constants";
import { formatCurrency, formatDateTime } from "@/lib/format";
import { Badge, Button, Input, Modal, PageLoader, Select } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

export default function AdminShipmentsPage() {
  const { showToast } = useToast();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [carriers, setCarriers] = useState<Carrier[]>([]);
  const [loading, setLoading] = useState(true);

  const [carModal, setCarModal] = useState(false);
  const [editingCar, setEditingCar] = useState<Carrier | null>(null);
  const [carForm, setCarForm] = useState({
    CAR_NAME: "",
    CAR_SERVICE: "",
    CAR_PHONE: "",
    CAR_TRACK_URL: "",
    CAR_RATE: "10",
  });

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        fetch("/api/admin/shipments", { cache: "no-store" }),
        fetch("/api/carriers", { cache: "no-store" }),
      ]);
      const sData = await sRes.json();
      const cData = await cRes.json();
      setShipments(sData.shipments || []);
      setCarriers(cData.carriers || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateShipStatus = async (shipId: number, status: string) => {
    const res = await fetch(`/api/admin/shipments/${shipId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ SHIP_STATUS: status }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Update failed.", "error");
    else {
      showToast("Shipment status updated.", "success");
      await load();
    }
  };

  const saveCarrier = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingCar ? `/api/carriers/${editingCar.CARRIER_ID}` : "/api/carriers";
    const method = editingCar ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...carForm, CAR_RATE: Number(carForm.CAR_RATE) }),
    });
    const data = await res.json();
    if (!res.ok) showToast(data.error || "Failed to save carrier.", "error");
    else {
      showToast(editingCar ? "Carrier updated." : "Carrier added.", "success");
      setCarModal(false);
      await load();
    }
  };

  const deleteCarrier = async (id: number) => {
    const res = await fetch(`/api/carriers/${id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("Carrier deleted.", "success");
      await load();
    } else {
      const d = await res.json();
      showToast(d.error || "Cannot delete carrier in use.", "error");
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Shipments &amp; Carriers</h1>
          <p className="text-sm text-muted">Track deliveries, update status milestones, and manage courier rates.</p>
        </div>
        <Button
          onClick={() => {
            setEditingCar(null);
            setCarForm({ CAR_NAME: "", CAR_SERVICE: "", CAR_PHONE: "", CAR_TRACK_URL: "", CAR_RATE: "10" });
            setCarModal(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add Carrier
        </Button>
      </div>

      {/* Shipments */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-line font-semibold text-sm">Active &amp; Past Shipments</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/70 text-left text-xs text-muted">
                <th className="px-6 py-3 font-medium">Tracking #</th>
                <th className="px-4 py-3 font-medium">Order</th>
                <th className="px-4 py-3 font-medium">Carrier</th>
                <th className="px-4 py-3 font-medium">Dispatched</th>
                <th className="px-4 py-3 font-medium">Est. Delivery</th>
                <th className="px-4 py-3 font-medium">Delivered</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {shipments.map((s) => (
                <tr key={s.SHIP_ID} className="hover:bg-canvas/40">
                  <td className="px-6 py-3.5 font-mono text-xs font-semibold text-ink">{s.SHIP_TRACKING}</td>
                  <td className="px-4 py-3.5">
                    <Link href={`/admin/orders/${s.ORDER_ID}`} className="font-mono text-brand-700 hover:underline">
                      #{s.ORDER_ID}
                    </Link>
                    <p className="text-xs text-muted">{s.CUST_FNAME} {s.CUST_LNAME}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="text-ink">{s.CAR_NAME}</p>
                    <p className="text-xs text-muted">{s.CAR_SERVICE}</p>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-muted">{formatDateTime(s.SHIP_DATE)}</td>
                  <td className="px-4 py-3.5 text-xs text-muted">{formatDateTime(s.SHIP_ESTIMATED)}</td>
                  <td className="px-4 py-3.5 text-xs text-muted">{formatDateTime(s.SHIP_DELIVERED)}</td>
                  <td className="px-6 py-3.5">
                    <Select
                      value={s.SHIP_STATUS}
                      onChange={(e) => updateShipStatus(s.SHIP_ID, e.target.value)}
                      className="py-1 text-xs"
                    >
                      {SHIPMENT_STATUSES.map((st) => (
                        <option key={st} value={st}>{st.replace(/_/g, " ")}</option>
                      ))}
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Carriers */}
      <div className="rounded-2xl border border-line bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-line font-semibold text-sm">Shipping Carriers &amp; Rates</div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6">
          {carriers.map((c) => (
            <div key={c.CARRIER_ID} className="rounded-xl border border-line bg-canvas/50 p-4 space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-ink">{c.CAR_NAME}</h3>
                  <p className="text-xs text-muted">{c.CAR_SERVICE}</p>
                </div>
                <div className="flex gap-1">
                  <button
                    onClick={() => {
                      setEditingCar(c);
                      setCarForm({
                        CAR_NAME: c.CAR_NAME,
                        CAR_SERVICE: c.CAR_SERVICE,
                        CAR_PHONE: c.CAR_PHONE || "",
                        CAR_TRACK_URL: c.CAR_TRACK_URL || "",
                        CAR_RATE: String(c.CAR_RATE),
                      });
                      setCarModal(true);
                    }}
                    className="p-1 text-muted hover:text-ink"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => deleteCarrier(c.CARRIER_ID)} className="p-1 text-muted hover:text-rose-600">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="text-lg font-bold text-brand-700 tabular-nums">{formatCurrency(c.CAR_RATE)}</p>
              <p className="text-xs text-muted">{c.CAR_PHONE || "—"}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={carModal} onClose={() => setCarModal(false)} title={editingCar ? "Edit Carrier" : "New Carrier"}>
        <form onSubmit={saveCarrier} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Carrier Name" required value={carForm.CAR_NAME} onChange={(e) => setCarForm({ ...carForm, CAR_NAME: e.target.value })} />
            <Input label="Service Level" required value={carForm.CAR_SERVICE} onChange={(e) => setCarForm({ ...carForm, CAR_SERVICE: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Flat Rate ($)" type="number" step="0.01" min="0" required value={carForm.CAR_RATE} onChange={(e) => setCarForm({ ...carForm, CAR_RATE: e.target.value })} />
            <Input label="Phone" value={carForm.CAR_PHONE} onChange={(e) => setCarForm({ ...carForm, CAR_PHONE: e.target.value })} />
          </div>
          <Input label="Tracking URL Template" value={carForm.CAR_TRACK_URL} onChange={(e) => setCarForm({ ...carForm, CAR_TRACK_URL: e.target.value })} placeholder="https://track.example/{tracking}" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" type="button" onClick={() => setCarModal(false)}>Cancel</Button>
            <Button type="submit">Save Carrier</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
