"use client";

import { useCallback, useEffect, useState } from "react";
import EmsPortalFrame from "@/components/ems/EmsPortalFrame";
import type { PurchaseOrderRecord, VendorRecord } from "@/lib/org-types";
import toast from "react-hot-toast";

export default function ProcurementPage() {
  const [vendors, setVendors] = useState<VendorRecord[]>([]);
  const [pos, setPos] = useState<PurchaseOrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [poForm, setPoForm] = useState({ vendorId: "", itemSummary: "", amountInr: "50000" });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/procurement");
      if (res.ok) {
        const d = await res.json();
        setVendors(d.vendors ?? []);
        setPos(d.purchaseOrders ?? []);
        if (!poForm.vendorId && d.vendors?.[0]?.id) {
          setPoForm((f) => ({ ...f, vendorId: d.vendors[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [poForm.vendorId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const createPo = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ems/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "CREATE_PO", vendorId: poForm.vendorId, itemSummary: poForm.itemSummary, amountInr: Number(poForm.amountInr) }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Failed");
    toast.success(`PO ${out.poNumber} submitted to Approval Engine`);
    setPoForm({ ...poForm, itemSummary: "" });
    await loadData();
  };

  const updatePoStatus = async (id: string, status: PurchaseOrderRecord["status"]) => {
    const res = await fetch("/api/ems/procurement", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "UPDATE_PO_STATUS", id, status }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || "Forbidden");
    toast.success(`PO marked ${status}`);
    await loadData();
  };

  return (
    <EmsPortalFrame
      title="Procurement & Vendor Management"
      subtitle="Registered suppliers, purchase requests wired into the Approval Engine, Purchase Orders, and Goods Receipt."
      loading={loading}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-7 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Purchase Orders</h2>
          <div className="space-y-3">
            {pos.map((po) => (
              <div key={po.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3.5 text-xs dark:border-gray-800">
                <div>
                  <p className="font-bold text-gray-900 dark:text-white">{po.poNumber} · {po.itemSummary}</p>
                  <p className="text-gray-500">{po.departmentCode} · ₹{po.amountInr.toLocaleString("en-IN")} · Status: <strong>{po.status}</strong></p>
                </div>
                <select
                  value={po.status}
                  onChange={(e) => updatePoStatus(po.id, e.target.value as PurchaseOrderRecord["status"])}
                  className="rounded border border-gray-200 px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-950"
                >
                  {["REQUESTED", "APPROVED", "ORDERED", "GOODS_RECEIVED", "INVOICED", "CANCELLED"].map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Raise Purchase Request / PO</h2>
            <form onSubmit={createPo} className="space-y-2.5 text-xs">
              <select value={poForm.vendorId} onChange={(e) => setPoForm({ ...poForm, vendorId: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950">
                {vendors.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.category})</option>)}
              </select>
              <input required placeholder="Item / Service Description" value={poForm.itemSummary} onChange={(e) => setPoForm({ ...poForm, itemSummary: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <input type="number" required placeholder="Amount (INR)" value={poForm.amountInr} onChange={(e) => setPoForm({ ...poForm, amountInr: e.target.value })} className="w-full rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950" />
              <button type="submit" className="w-full rounded-lg bg-gray-900 py-2 font-semibold text-white dark:bg-white dark:text-gray-900">Submit Purchase Order</button>
            </form>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">Approved Vendors</h2>
            <div className="space-y-2">
              {vendors.map((v) => (
                <div key={v.id} className="rounded-lg border border-gray-200 p-3 text-xs dark:border-gray-800">
                  <p className="font-bold text-gray-900 dark:text-white">{v.name} ({v.vendorCode})</p>
                  <p className="text-gray-500">GST: {v.gstNumber} · Rating: {v.rating}/5</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </EmsPortalFrame>
  );
}
