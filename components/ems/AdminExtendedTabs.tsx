"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  MeetingRoomRecord,
  RoomBookingRecord,
  TravelRequestRecord,
  VisitorRecord,
} from "@/lib/org-types";
import toast from "react-hot-toast";

export default function AdminExtendedTabs({
  canManageAdmin,
}: {
  canManageAdmin: boolean;
}) {
  const [rooms, setRooms] = useState<MeetingRoomRecord[]>([]);
  const [bookings, setBookings] = useState<RoomBookingRecord[]>([]);
  const [visitors, setVisitors] = useState<VisitorRecord[]>([]);
  const [travels, setTravels] = useState<TravelRequestRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [bookForm, setBookForm] = useState({
    roomId: "",
    title: "",
    date: "2027-01-05",
    startTime: "11:00",
    endTime: "12:00",
  });

  const [visForm, setVisForm] = useState({
    visitorName: "",
    company: "",
    purpose: "",
    visitDate: "2026-12-30",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/ems/admin-extended");
      if (res.ok) {
        const d = await res.json();
        setRooms(d.rooms ?? []);
        setBookings(d.bookings ?? []);
        setVisitors(d.visitors ?? []);
        setTravels(d.travels ?? []);
        if (!bookForm.roomId && d.rooms?.[0]?.id) {
          setBookForm((f) => ({ ...f, roomId: d.rooms[0].id }));
        }
      }
    } finally {
      setLoading(false);
    }
  }, [bookForm.roomId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const bookRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ems/admin-extended", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "BOOK_ROOM", ...bookForm }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || out.message || "Failed");
    toast.success("Meeting room booked");
    setBookForm({ ...bookForm, title: "" });
    await loadData();
  };

  const registerVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/ems/admin-extended", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REGISTER_VISITOR", ...visForm }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || out.message || "Failed");
    toast.success(`Visitor badge ${out.badgeCode} issued`);
    setVisForm({ visitorName: "", company: "", purpose: "", visitDate: "2026-12-30" });
    await loadData();
  };

  const decideTravel = async (id: string, status: "APPROVED" | "REJECTED") => {
    const res = await fetch("/api/ems/admin-extended", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "DECIDE_TRAVEL", id, status }),
    });
    const out = await res.json();
    if (!res.ok) return toast.error(out.error || out.message || "Forbidden");
    toast.success(`Travel request ${status}`);
    await loadData();
  };

  if (loading) {
    return <div className="h-40 animate-pulse rounded-xl bg-gray-200 dark:bg-gray-900" />;
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-6 dark:border-gray-800 dark:bg-gray-900">
        <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
          Meeting Room Bookings ({bookings.length})
        </h3>
        <form onSubmit={bookRoom} className="mb-4 space-y-2 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <select
              value={bookForm.roomId}
              onChange={(e) => setBookForm({ ...bookForm, roomId: e.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.branchCode} · {r.capacity} seats)
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Meeting Title"
              value={bookForm.title}
              onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })}
              className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700 dark:bg-gray-950"
            />
          </div>
          <div className="grid grid-cols-4 gap-2">
            <input type="date" value={bookForm.date} onChange={(e) => setBookForm({ ...bookForm, date: e.target.value })} className="col-span-2 rounded-lg border border-gray-200 px-2 py-1.5 dark:border-gray-700 dark:bg-gray-950" />
            <input value={bookForm.startTime} onChange={(e) => setBookForm({ ...bookForm, startTime: e.target.value })} className="rounded-lg border border-gray-200 px-2 py-1.5 dark:border-gray-700 dark:bg-gray-950" />
            <button type="submit" className="rounded-lg bg-gray-900 font-semibold text-white dark:bg-white dark:text-gray-900">
              Book
            </button>
          </div>
        </form>
        <div className="space-y-2 text-xs">
          {bookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-3 dark:border-gray-800">
              <span><strong>{b.title}</strong> · {b.date} ({b.startTime}-{b.endTime})</span>
              <span className="font-semibold text-emerald-600">{b.status}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-6 lg:col-span-6">
        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Visitor Desk ({visitors.length})
          </h3>
          <form onSubmit={registerVisitor} className="mb-3 grid grid-cols-3 gap-2 text-xs">
            <input required placeholder="Visitor Name" value={visForm.visitorName} onChange={(e) => setVisForm({ ...visForm, visitorName: e.target.value })} className="rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950" />
            <input required placeholder="Company" value={visForm.company} onChange={(e) => setVisForm({ ...visForm, company: e.target.value })} className="rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950" />
            <button type="submit" className="rounded-lg bg-indigo-600 font-semibold text-white">Pre-Register</button>
            <input required placeholder="Purpose of visit" value={visForm.purpose} onChange={(e) => setVisForm({ ...visForm, purpose: e.target.value })} className="col-span-3 rounded-lg border border-gray-200 px-2.5 py-1.5 dark:border-gray-700 dark:bg-gray-950" />
          </form>
          <div className="space-y-2 text-xs">
            {visitors.map((v) => (
              <div key={v.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-2.5 dark:border-gray-800">
                <span><strong>{v.visitorName}</strong> ({v.company}) · Badge {v.badgeCode}</span>
                <span className="font-semibold text-sky-600">{v.status}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
          <h3 className="mb-3 text-sm font-bold text-gray-900 dark:text-white">
            Travel Approvals ({travels.length})
          </h3>
          <div className="space-y-2 text-xs">
            {travels.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 p-3 dark:border-gray-800">
                <span><strong>{t.destination}</strong> ({t.startDate}) · ₹{t.estimatedCostInr.toLocaleString("en-IN")}</span>
                {canManageAdmin && t.status === "PENDING" ? (
                  <div className="flex gap-1.5">
                    <button onClick={() => decideTravel(t.id, "APPROVED")} className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white">Approve</button>
                    <button onClick={() => decideTravel(t.id, "REJECTED")} className="rounded bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white">Reject</button>
                  </div>
                ) : (
                  <span className="font-semibold">{t.status}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
