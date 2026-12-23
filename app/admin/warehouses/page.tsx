
"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, MapPin, Phone, User } from "lucide-react";
import { Warehouse } from "@/types";
import { Button, ConfirmDialog, Input, Modal, PageLoader } from "@/components/ui";
import { useToast } from "@/hooks/useToast";

interface Country {
  name: string;
  code: string;
}

const EMPTY = {
  WH_NAME: "",
  WH_CITY: "",
  WH_COUNTRY: "",
  WH_PHONE: "",
  WH_CAPACITY: "10000",
  WH_MANAGER: "",
};

export default function AdminWarehousesPage() {
  const { showToast } = useToast();

  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [countries, setCountries] = useState<Country[]>([]);
  const [cities, setCities] = useState<string[]>([]);

  const [loading, setLoading] = useState(true);
  const [countriesLoading, setCountriesLoading] = useState(false);
  const [citiesLoading, setCitiesLoading] = useState(false);

  const [selectedCountryCode, setSelectedCountryCode] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Warehouse | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [deleteTarget, setDeleteTarget] = useState<Warehouse | null>(null);

  const load = async () => {
    setLoading(true);

    try {
      const res = await fetch("/api/admin/warehouses", {
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to load warehouses.");
      }

      setWarehouses(data.warehouses || []);
    } catch {
      showToast("Failed to load warehouses.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchCountries = async (): Promise<Country[]> => {
    setCountriesLoading(true);

    try {
      const res = await fetch("/api/locations/countries");

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to load countries.");
      }

      const result: Country[] = data.countries || [];

      setCountries(result);

      return result;
    } catch {
      showToast("Unable to load countries.", "error");
      return [];
    } finally {
      setCountriesLoading(false);
    }
  };

  const fetchCities = async (countryCode: string): Promise<string[]> => {
    setCitiesLoading(true);

    try {
      const res = await fetch("/api/locations/cities", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          countryCode,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Unable to load cities.");
      }

      const result: string[] = data.cities || [];

      setCities(result);

      return result;
    } catch {
      setCities([]);
      showToast("Unable to load cities for this country.", "error");
      return [];
    } finally {
      setCitiesLoading(false);
    }
  };

  useEffect(() => {
    void load();
    void fetchCountries();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setSelectedCountryCode("");
    setCities([]);
    setModalOpen(true);
  };

  const openEdit = async (w: Warehouse) => {
    setEditing(w);

    setForm({
      WH_NAME: w.WH_NAME,
      WH_CITY: w.WH_CITY,
      WH_COUNTRY: w.WH_COUNTRY || "",
      WH_PHONE: w.WH_PHONE || "",
      WH_CAPACITY: String(w.WH_CAPACITY),
      WH_MANAGER: w.WH_MANAGER || "",
    });

    setCities([]);
    setModalOpen(true);

    let availableCountries = countries;

    if (availableCountries.length === 0) {
      availableCountries = await fetchCountries();
    }

    const matchingCountry = availableCountries.find(
      (country) =>
        country.name.toLowerCase() ===
        (w.WH_COUNTRY || "").toLowerCase()
    );

    if (matchingCountry) {
      setSelectedCountryCode(matchingCountry.code);

      await fetchCities(matchingCountry.code);
    } else {
      setSelectedCountryCode("");
    }
  };

  const handleCountryChange = async (
    e: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const countryCode = e.target.value;

    setSelectedCountryCode(countryCode);
    setCities([]);

    const selectedCountry = countries.find(
      (country) => country.code === countryCode
    );

    setForm((previous) => ({
      ...previous,
      WH_COUNTRY: selectedCountry?.name || "",
      WH_CITY: "",
    }));

    if (countryCode) {
      await fetchCities(countryCode);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCountryCode || !form.WH_COUNTRY) {
      showToast("Please select a country.", "error");
      return;
    }

    if (!form.WH_CITY) {
      showToast("Please select a city.", "error");
      return;
    }

    const url = editing
      ? `/api/admin/warehouses/${editing.WAREHOUSE_ID}`
      : "/api/admin/warehouses";

    const method = editing ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...form,
          WH_CAPACITY: Number(form.WH_CAPACITY),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || "Failed to save warehouse.", "error");
      } else {
        showToast(
          editing ? "Warehouse updated." : "Warehouse added.",
          "success"
        );

        setModalOpen(false);

        await load();
      }
    } catch {
      showToast("Something went wrong while saving.", "error");
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    try {
      const res = await fetch(
        `/api/admin/warehouses/${deleteTarget.WAREHOUSE_ID}`,
        { method: "DELETE" }
      );

      if (res.ok) {
        showToast("Warehouse deleted.", "success");
        await load();
      } else {
        const data = await res.json();
        showToast(data.error || "Cannot delete warehouse.", "error");
      }
    } catch {
      showToast("Failed to delete warehouse.", "error");
    }

    setDeleteTarget(null);
  };

  if (loading) return <PageLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Warehouses</h1>
          <p className="text-sm text-muted">
            Fulfillment hubs linked directly to SKU inventory records.
          </p>
        </div>

        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> Add Warehouse
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {warehouses.map((w) => (
          <div
            key={w.WAREHOUSE_ID}
            className="rounded-2xl border border-line bg-white p-6 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-base font-bold text-ink">
                  {w.WH_NAME}
                </h2>

                <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3.5 w-3.5" />
                  {w.WH_CITY}, {w.WH_COUNTRY || "Country not set"}
                </p>
              </div>

              <div className="flex gap-1">
                <button
                  onClick={() => openEdit(w)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink"
                >
                  <Pencil className="h-4 w-4" />
                </button>

                <button
                  onClick={() => setDeleteTarget(w)}
                  className="p-1.5 rounded-lg text-muted hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5 text-sm text-muted">
              <p className="flex items-center gap-2">
                <User className="h-3.5 w-3.5" />
                Manager:
                <span className="text-ink font-medium">
                  {w.WH_MANAGER || "—"}
                </span>
              </p>

              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5" />
                {w.WH_PHONE || "—"}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
              <div>
                <p className="text-xs text-muted">SKUs</p>
                <p className="font-bold text-ink tabular-nums">
                  {w.sku_count ?? 0}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Units</p>
                <p className="font-bold text-brand-700 tabular-nums">
                  {w.total_units ?? 0}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">Capacity</p>
                <p className="font-bold text-ink tabular-nums">
                  {Number(w.WH_CAPACITY).toLocaleString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Warehouse" : "New Warehouse"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Warehouse Name"
            required
            value={form.WH_NAME}
            onChange={(e) =>
              setForm({ ...form, WH_NAME: e.target.value })
            }
          />

          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Country *
              </label>

              <select
                required
                value={selectedCountryCode}
                onChange={handleCountryChange}
                disabled={countriesLoading}
                className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
              >
                <option value="">
                  {countriesLoading
                    ? "Loading countries..."
                    : "Select a country"}
                </option>

                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                City *
              </label>

              <select
                required
                value={form.WH_CITY}
                onChange={(e) =>
                  setForm({ ...form, WH_CITY: e.target.value })
                }
                disabled={!selectedCountryCode || citiesLoading}
                className="w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-ink outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-60"
              >
                <option value="">
                  {citiesLoading
                    ? "Loading cities..."
                    : !selectedCountryCode
                      ? "Select a country first"
                      : cities.length === 0
                        ? "No cities available"
                        : "Select a city"}
                </option>

                {form.WH_CITY && !cities.includes(form.WH_CITY) && (
                  <option value={form.WH_CITY}>
                    {form.WH_CITY}
                  </option>
                )}

                {cities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <Input
            label="Phone"
            value={form.WH_PHONE}
            onChange={(e) =>
              setForm({ ...form, WH_PHONE: e.target.value })
            }
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Capacity (units)"
              type="number"
              min="0"
              value={form.WH_CAPACITY}
              onChange={(e) =>
                setForm({ ...form, WH_CAPACITY: e.target.value })
              }
            />

            <Input
              label="Manager"
              value={form.WH_MANAGER}
              onChange={(e) =>
                setForm({ ...form, WH_MANAGER: e.target.value })
              }
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              type="button"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </Button>

            <Button type="submit">Save Warehouse</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete Warehouse"
        message={`Delete "${deleteTarget?.WH_NAME}" and its associated inventory rows?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
