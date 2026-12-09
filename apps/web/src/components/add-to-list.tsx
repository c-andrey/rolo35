"use client";
import { useState } from "react";
import { api, ApiError } from "@/lib/api";

type MyList = { id: number; title: string; count: number };

export function AddToList({ filmId, handle }: { filmId: number; handle: string }) {
  const [open, setOpen] = useState(false);
  const [lists, setLists] = useState<MyList[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  async function toggle() {
    setOpen(!open);
    if (!lists) setLists((await api<{ lists: MyList[] }>(`/users/${handle}/lists`)).lists);
  }
  async function add(listId: number, title: string) {
    try {
      await api(`/lists/${listId}/items`, { body: { filmId } });
      setMsg(`Adicionado a “${title}”`);
      setOpen(false);
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : "Erro");
    }
  }
  return (
    <div className="relative">
      <button className="btn btn-ghost" onClick={toggle}>
        + Lista
      </button>
      {msg && <p className="absolute left-0 top-full mt-1 whitespace-nowrap text-xs text-teal">{msg}</p>}
      {open && (
        <div className="card absolute left-0 top-full z-20 mt-2 w-64 p-2 shadow-2xl">
          {lists === null && <p className="p-2 text-sm text-mute">Carregando…</p>}
          {lists?.map((l) => (
            <button key={l.id} onClick={() => add(l.id, l.title)} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-ink-3">
              {l.title} <span className="text-xs text-dim">({l.count})</span>
            </button>
          ))}
          <form
            className="mt-1 flex gap-1 border-t border-line pt-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newTitle.trim()) return;
              const { id } = await api<{ id: number }>("/lists", { body: { title: newTitle.trim() } });
              await add(id, newTitle.trim());
              setLists(null);
              setNewTitle("");
            }}
          >
            <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Nova lista…" className="input py-1 text-sm" />
            <button className="btn btn-primary px-3 py-1">+</button>
          </form>
        </div>
      )}
    </div>
  );
}
