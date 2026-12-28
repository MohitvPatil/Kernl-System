"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Navbar from "@/components/ui/Navbar";
import useAuth from "@/hooks/useAuth";
import toast from "react-hot-toast";
import { FolderKanban, MessageSquare, Search, Send, User } from "lucide-react";

interface ProjectRoom {
  id: string;
  roomId: string;
  title: string;
  departmentCode: string;
}

interface DmPeer {
  id: string;
  employeeId: string;
  name: string;
  position: string;
  departmentCode: string;
  systemRole: string;
  hasHistory: boolean;
}

interface ChatMsg {
  id: string;
  roomType: "PROJECT" | "DM";
  roomId: string;
  senderId: string;
  body: string;
  createdAt: string;
  sender: {
    id: string;
    name: string;
    position: string;
    departmentCode: string;
    systemRole: string;
  };
}

function ChatWorkspace() {
  const { user } = useAuth();
  const searchParams = useSearchParams();

  const [projects, setProjects] = useState<ProjectRoom[]>([]);
  const [peers, setPeers] = useState<DmPeer[]>([]);
  const [peerSearch, setPeerSearch] = useState("");
  const [selectedRoom, setSelectedRoom] = useState<{
    roomType: "PROJECT" | "DM";
    id: string;
    title: string;
    subtitle: string;
  } | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);

  const loadThreads = useCallback(async () => {
    const res = await fetch("/api/chat?mode=threads");
    if (!res.ok) return;
    const data = await res.json();
    const projList: ProjectRoom[] = data.projects || [];
    const peerList: DmPeer[] = data.peers || [];
    setProjects(projList);
    setPeers(peerList);

    const paramType = searchParams.get("roomType");
    const paramProj = searchParams.get("projectId");
    const paramPeer = searchParams.get("peerId");

    setSelectedRoom((prev) => {
      if (paramType === "DM" && paramPeer) {
        const found = peerList.find((p) => p.id === paramPeer);
        if (found) {
          return {
            roomType: "DM",
            id: found.id,
            title: found.name,
            subtitle: `${found.position} · ${found.departmentCode}`,
          };
        }
      }
      if (paramType === "PROJECT" && paramProj) {
        const found = projList.find((p) => p.id === paramProj);
        if (found) {
          return {
            roomType: "PROJECT",
            id: found.id,
            title: found.title,
            subtitle: `Project Team Chat · ${found.departmentCode}`,
          };
        }
      }
      if (prev) return prev;
      if (projList[0]) {
        return {
          roomType: "PROJECT",
          id: projList[0].id,
          title: projList[0].title,
          subtitle: `Project Team Chat · ${projList[0].departmentCode}`,
        };
      }
      return null;
    });
  }, [searchParams]);

  const loadMessages = useCallback(async () => {
    if (!selectedRoom) return;
    const query =
      selectedRoom.roomType === "PROJECT"
        ? `roomType=PROJECT&projectId=${encodeURIComponent(selectedRoom.id)}`
        : `roomType=DM&peerId=${encodeURIComponent(selectedRoom.id)}`;
    const res = await fetch(`/api/chat?${query}`);
    if (res.ok) {
      setMessages(await res.json());
    }
  }, [selectedRoom]);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    loadMessages();
    const timer = setInterval(loadMessages, 3000);
    return () => clearInterval(timer);
  }, [loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || !selectedRoom) return;
    setSending(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          selectedRoom.roomType === "PROJECT"
            ? { roomType: "PROJECT", projectId: selectedRoom.id, body: draft.trim() }
            : { roomType: "DM", recipientId: selectedRoom.id, body: draft.trim() }
        ),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.message || "Failed to send message");
        return;
      }
      setDraft("");
      setMessages((prev) => [...prev, data]);
    } finally {
      setSending(false);
    }
  };

  const sortedPeers = [...peers]
    .filter((p) =>
      peerSearch
        ? `${p.name} ${p.position} ${p.departmentCode} ${p.employeeId}`
            .toLowerCase()
            .includes(peerSearch.toLowerCase())
        : true
    )
    .sort((a, b) => Number(b.hasHistory) - Number(a.hasHistory));

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 md:px-8">
      <div className="mb-4">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
          <MessageSquare size={22} />
          Inbuilt Team Chat
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Project-wise team rooms and 1-on-1 direct messages (persisted in `/data/chat_messages.json`).
        </p>
      </div>

      <div className="grid h-[72vh] grid-cols-1 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 md:grid-cols-12">
        {/* Sidebar: Project Rooms + 1-on-1 DMs */}
        <div className="flex flex-col overflow-y-auto border-r border-gray-200 p-4 dark:border-gray-800 md:col-span-4">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            Project Team Chats ({projects.length})
          </p>
          <div className="mb-5 space-y-1">
            {projects.map((p) => {
              const active = selectedRoom?.roomType === "PROJECT" && selectedRoom.id === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() =>
                    setSelectedRoom({
                      roomType: "PROJECT",
                      id: p.id,
                      title: p.title,
                      subtitle: `Project Team Chat · ${p.departmentCode}`,
                    })
                  }
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition ${
                    active
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  }`}
                >
                  <FolderKanban size={14} className="shrink-0" />
                  <span className="truncate font-semibold">{p.title}</span>
                </button>
              );
            })}
          </div>

          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
            1-on-1 Direct Messages
          </p>
          <div className="relative mb-2">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={peerSearch}
              onChange={(e) => setPeerSearch(e.target.value)}
              placeholder="Find employee (HR, IT, Manager)..."
              className="w-full rounded-lg border border-gray-200 py-1.5 pl-8 pr-3 text-xs outline-none dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>
          <div className="space-y-1 overflow-y-auto">
            {sortedPeers.map((peer) => {
              const active = selectedRoom?.roomType === "DM" && selectedRoom.id === peer.id;
              return (
                <button
                  key={peer.id}
                  onClick={() =>
                    setSelectedRoom({
                      roomType: "DM",
                      id: peer.id,
                      title: peer.name,
                      subtitle: `${peer.position} · ${peer.departmentCode}`,
                    })
                  }
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs transition ${
                    active
                      ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                      : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                  }`}
                >
                  <User size={14} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{peer.name}</p>
                    <p
                      className={`truncate text-[10px] ${
                        active ? "opacity-75" : "text-gray-400"
                      }`}
                    >
                      {peer.departmentCode} · {peer.position}
                    </p>
                  </div>
                  {peer.hasHistory && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Message Pane */}
        <div className="flex flex-col md:col-span-8">
          {selectedRoom ? (
            <>
              <div className="border-b border-gray-200 px-6 py-4 dark:border-gray-800">
                <h2 className="text-sm font-bold text-gray-900 dark:text-white">
                  {selectedRoom.title}
                </h2>
                <p className="text-xs text-gray-400">{selectedRoom.subtitle}</p>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto p-6">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-400">
                    No messages in this conversation yet. Say hello!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isSelf = m.senderId === user?.id;
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
                      >
                        <div className="mb-1 flex items-center gap-2 text-[10px] text-gray-400">
                          <span className="font-bold text-gray-600 dark:text-gray-300">
                            {m.sender.name}
                          </span>
                          <span>
                            {m.sender.departmentCode} · {m.sender.systemRole}
                          </span>
                          <span>{new Date(m.createdAt).toLocaleTimeString()}</span>
                        </div>
                        <div
                          className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                            isSelf
                              ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100"
                          }`}
                        >
                          {m.body}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={handleSend}
                className="flex gap-3 border-t border-gray-200 p-4 dark:border-gray-800"
              >
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={`Message ${selectedRoom.title}...`}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm outline-none focus:border-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
                <button
                  disabled={sending || !draft.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-gray-800 disabled:opacity-40 dark:bg-white dark:text-gray-900"
                >
                  <Send size={14} />
                  Send
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 items-center justify-center text-sm text-gray-400">
              Select a project room or employee to start chatting.
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

export default function ChatPage() {
  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50 transition-colors dark:bg-gray-950">
        <Navbar />
        <Suspense fallback={<div className="p-10 text-center text-sm text-gray-400">Loading chat...</div>}>
          <ChatWorkspace />
        </Suspense>
      </div>
    </ProtectedRoute>
  );
}
