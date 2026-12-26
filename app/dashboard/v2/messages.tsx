"use client";
import {useUiLanguage} from "@/lib/coaching/ui-language";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { displayName, formatDate } from "@/lib/coaching/types";
import type { Profile } from "@/lib/coaching/types";
import styles from "./care.module.css";

type Message = { id: string; sender_id: string; receiver_id: string; body: string; read_at: string | null; created_at: string };
type MessagesProps = { userId: string; contacts: Profile[]; onUnreadChange?: (count: number) => void; active?: boolean };
const columns = "id,sender_id,receiver_id,body,read_at,created_at";
const pageSize = 50;

function mergeMessages(existing: Message[], incoming: Message[]) {
  const byId = new Map(existing.map(message => [message.id, message]));
  for (const message of incoming) {
    const prior = byId.get(message.id);
    byId.set(message.id, { ...message, read_at: message.read_at ?? prior?.read_at ?? null });
  }
  return Array.from(byId.values()).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}

export function MessagesPanel(props: MessagesProps) {
  return <MessagesContent key={props.userId} {...props} />;
}

function MessagesContent({ userId, contacts, onUnreadChange, active = true }: MessagesProps) {
 const ui=useUiLanguage();

  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [unreadLimited, setUnreadLimited] = useState(false);
  const [unreadError, setUnreadError] = useState("");
  const [totalUnread, setTotalUnread] = useState(0);
  const version = useRef(0);
  const enabledRef = useRef(active);
  enabledRef.current = active;
  const callbackRef = useRef(onUnreadChange);
  callbackRef.current = onUnreadChange;
  const contactIds = useMemo(() => contacts.filter(contact => contact.id !== userId).map(contact => contact.id).sort().join(","), [contacts, userId]);
  const selected = contacts.find(contact => contact.id === selectedId) ?? contacts.find(contact => contact.id !== userId);

  const refreshUnread = useCallback(async () => {
    if (!enabledRef.current) return;
    const call = ++version.current;
    if (!contactIds) { setUnread({}); setTotalUnread(0); callbackRef.current?.(0); return; }
    try {
      const { data, error, count } = await createClient().from("messages").select("sender_id", { count: "exact" }).eq("receiver_id", userId).is("read_at", null).in("sender_id", contactIds.split(",")).limit(1000);
      if (call !== version.current) return;
      if (error) throw error;
      const counts: Record<string, number> = {};
      for (const message of data ?? []) counts[message.sender_id] = (counts[message.sender_id] ?? 0) + 1;
      setUnread(counts);
      setUnreadLimited((count ?? 0) > (data?.length ?? 0));
      setTotalUnread(count ?? 0);
      setUnreadError("");
      callbackRef.current?.(count ?? 0);
    } catch { if (call === version.current) setUnreadError("Okunmamış mesaj sayısı güncellenemedi."); }
  }, [userId, contactIds]);

  useEffect(() => {
    if (!active) return;
    void refreshUnread();
    const refresh = () => { if (document.visibilityState === "visible") void refreshUnread(); };
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { version.current++; window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [refreshUnread, active]);

  const filtered = contacts.filter(contact => contact.id !== userId && `${contact.full_name ?? ""} ${contact.email ?? ""}`.toLocaleLowerCase("tr-TR").includes(search.trim().toLocaleLowerCase("tr-TR")));

  if (!contacts.some(contact => contact.id !== userId)) return <section className="v2-card"><h3>{""+ui("Mesajlar")+""}</h3><div className="v2-empty">{""+ui("Koç ve sporcu bağlantın kurulduğunda konuşmaların burada olacak.")+""}</div></section>;

  return <section className={`${styles.messenger} v2-card`} aria-label={ui("Koç ve sporcu mesajlaşması")}>
    <aside className={styles.contactPanel}>
      <div className={styles.contactHeading}><h3>{""+ui("Mesajlar")+""}</h3>{totalUnread > 0 && <span className={styles.unreadBadge} aria-label={`${totalUnread} ${ui("okunmamış mesaj")}`}>{totalUnread > 99 ? "99+" : totalUnread}</span>}</div>
      {contacts.length > 1 && <label className={styles.contactSearch}><span className={styles.srOnly}>{""+ui("Konuşmalarda ara")+""}</span><input className="v2-input" type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder={ui("İsim veya e-posta ara")} /></label>}
      <div className={styles.contactList} role="group" aria-label={ui("Konuşma seç")}>
        {filtered.map(contact => <button className={`${styles.contact} ${selected?.id === contact.id ? styles.selectedContact : ""}`} key={contact.id} onClick={() => setSelectedId(contact.id)} aria-pressed={selected?.id === contact.id} type="button">
          <span className={styles.avatar} aria-hidden="true">{displayName(contact).slice(0, 2).toLocaleUpperCase("tr-TR")}</span><span className={styles.contactName}><strong>{displayName(contact)}</strong><small>{contact.role === "coach" ? ui("Koçun") : ui("Sporcu")}</small></span>{unread[contact.id] > 0 && <span className={styles.unreadBadge} aria-label={`${unreadLimited ? ui("En az ") : ""}${unread[contact.id]} ${ui("okunmamış mesaj")}`}>{unread[contact.id] > 99 ? "99+" : `${unread[contact.id]}${unreadLimited ? "+" : ""}`}</span>}
        </button>)}
        {!filtered.length && <p className="v2-muted">{""+ui("Aramana uygun konuşma bulunamadı.")+""}</p>}
      </div>
      {unreadError && <p className="v2-muted" role="status">{ui(unreadError)}</p>}
    </aside>
    {selected && <Conversation key={`${userId}:${selected.id}`} userId={userId} contact={selected} onRead={refreshUnread} enabled={active} />}
  </section>;
}

function Conversation({ userId, contact, onRead, enabled }: { userId: string; contact: Profile; onRead: () => Promise<void>; enabled: boolean }) {
 const ui=useUiLanguage();

  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [sendError, setSendError] = useState("");
  const [readError, setReadError] = useState("");
  const [notice, setNotice] = useState("");
  const mounted = useRef(true);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const loadVersion = useRef(0);
  const loadingRef = useRef(false);
  const sendPending = useRef(false);
  const sendId = useRef<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  const wasLoaded = useRef(false);
  const syncCursor = useRef<Message | null>(null);
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  const readPending = useRef(new Set<string>());
  const olderPending = useRef(false);

  const markRead = useCallback(async (rows: Message[]) => {
    if (document.visibilityState !== "visible" || !mounted.current || !enabledRef.current) return;
    const ids = rows.filter(message => message.receiver_id === userId && !message.read_at && !readPending.current.has(message.id)).map(message => message.id);
    if (!ids.length) return;
    ids.forEach(id => readPending.current.add(id));
    try {
      const timestamp = new Date().toISOString();
      const { data, error } = await createClient().from("messages").update({ read_at: timestamp }).eq("receiver_id", userId).eq("sender_id", contact.id).in("id", ids).is("read_at", null).select("id,read_at");
      if (!mounted.current) return;
      if (error) throw error;
      const marked = new Map((data ?? []).map(row => [row.id, row.read_at]));
      setMessages(current => current.map(message => marked.has(message.id) ? { ...message, read_at: marked.get(message.id) ?? message.read_at } : message));
      setReadError("");
      await onRead();
    } catch { if (mounted.current) setReadError("Mesajlar okundu olarak işaretlenemedi. Bir sonraki yenilemede tekrar denenecek."); }
    finally { ids.forEach(id => readPending.current.delete(id)); }
  }, [userId, contact.id, onRead]);

  const load = useCallback(async () => {
    if (!enabledRef.current || loadingRef.current) return;
    loadingRef.current = true;
    const version = ++loadVersion.current;
    try {
      const supabase = createClient();
      let rows: Message[] = [];
      let nextCursor = syncCursor.current;
      if (!wasLoaded.current) {
        const initial = await supabase.from("messages").select(columns).in("sender_id", [userId, contact.id]).in("receiver_id", [userId, contact.id]).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
        if (!mounted.current || version !== loadVersion.current) return;
        if (initial.error) throw initial.error;
        rows = (initial.data ?? []) as Message[];
        nextCursor = rows[0] ?? null;
        setHasOlder(rows.length === pageSize);
        wasLoaded.current = true;
      } else {
        // Advance through every unseen row in order; a busy conversation must not
        // lose messages merely because more than one page arrived between polls.
        for (let page = 0; page < 5; page++) {
          const cursor = nextCursor;
          let nextQuery = supabase.from("messages").select(columns).in("sender_id", [userId, contact.id]).in("receiver_id", [userId, contact.id]);
          if (cursor) nextQuery = nextQuery.or(`created_at.gt.${cursor.created_at},and(created_at.eq.${cursor.created_at},id.gt.${cursor.id})`);
          const next = await nextQuery.order("created_at", { ascending: true }).order("id", { ascending: true }).limit(100);
          if (!mounted.current || version !== loadVersion.current) return;
          if (next.error) throw next.error;
          const batch = (next.data ?? []) as Message[];
          rows.push(...batch);
          if (batch.length) nextCursor = batch[batch.length - 1];
          if (batch.length < 100) break;
        }
        const recentIds = messagesRef.current.slice(-pageSize).map(message => message.id);
        if (recentIds.length) {
          const readStates = await supabase.from("messages").select(columns).in("id", recentIds).in("sender_id", [userId, contact.id]).in("receiver_id", [userId, contact.id]);
          if (!mounted.current || version !== loadVersion.current) return;
          if (readStates.error) throw readStates.error;
          rows.push(...((readStates.data ?? []) as Message[]));
        }
      }
      syncCursor.current = nextCursor;
      setMessages(current => mergeMessages(current, rows));
      setLoadError("");
      void markRead(rows);
    } catch { if (mounted.current && version === loadVersion.current) setLoadError("Mesajlar yüklenemedi. Bağlantını kontrol edip tekrar dene."); }
    finally { loadingRef.current = false; if (mounted.current && version === loadVersion.current) setLoading(false); }
  }, [userId, contact.id, markRead]);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; loadVersion.current++; loadingRef.current = false; };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    void load();
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    const timer = window.setInterval(refresh, 15_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, [load, enabled]);

  // Realtime signals prompt a fresh RLS-scoped fetch; polling remains as a fallback.
  useEffect(() => {
    if (!enabled) return;
    const db = createClient();
    const channel = db.channel(`conversation:${userId}:${contact.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, payload => {
        const row = (payload.new || payload.old) as { sender_id?: string; receiver_id?: string };
        if ((row.sender_id === userId && row.receiver_id === contact.id) ||
            (row.sender_id === contact.id && row.receiver_id === userId)) {
          void load();
        }
      }).subscribe();
    return () => { void db.removeChannel(channel); };
  }, [enabled, userId, contact.id, load]);

  useEffect(() => {
    if (stickToBottom.current && scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight;
  }, [messages]);

  async function loadOlder() {
    const oldest = messages[0];
    if (!oldest || olderPending.current || loadingOlder) return;
    olderPending.current = true; setLoadingOlder(true);
    const oldHeight = scroll.current?.scrollHeight ?? 0;
    try {
      const { data, error } = await createClient().from("messages").select(columns).in("sender_id", [userId, contact.id]).in("receiver_id", [userId, contact.id]).or(`created_at.lt.${oldest.created_at},and(created_at.eq.${oldest.created_at},id.lt.${oldest.id})`).order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
      if (!mounted.current) return;
      if (error) throw error;
      const rows = (data ?? []) as Message[];
      stickToBottom.current = false;
      setMessages(current => mergeMessages(current, rows));
      setHasOlder(rows.length === pageSize);
      setLoadError("");
      requestAnimationFrame(() => { if (scroll.current) scroll.current.scrollTop += scroll.current.scrollHeight - oldHeight; });
      void markRead(rows);
    } catch { if (mounted.current) setLoadError("Önceki mesajlar yüklenemedi. Tekrar dene."); }
    finally { olderPending.current = false; if (mounted.current) setLoadingOlder(false); }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!enabledRef.current || sendPending.current) return;
    const body = draft.trim();
    if (!body || body.length > 4000) { setSendError("1–4000 karakter arasında bir mesaj yaz."); return; }
    sendPending.current = true; setBusy(true); setSendError(""); setNotice("");
    const id = sendId.current ?? crypto.randomUUID();
    sendId.current = id;
    try {
      const supabase = createClient();
      let { data, error } = await supabase.from("messages").insert({ id, sender_id: userId, receiver_id: contact.id, body }).select(columns).single();
      if (error?.code === "23505") {
        const previous = await supabase.from("messages").select(columns).eq("id", id).eq("sender_id", userId).eq("receiver_id", contact.id).single();
        data = previous.data; error = previous.error;
      }
      if (!mounted.current) return;
      if (error || !data) throw new Error();
      stickToBottom.current = true;
      setMessages(current => mergeMessages(current, [data as Message]));
      setDraft(""); sendId.current = null;
      setNotice("Mesaj gönderildi.");
      void load();
    } catch { if (mounted.current) setSendError("Mesaj gönderilemedi. Yazdığın metin korundu; tekrar dene."); }
    finally { sendPending.current = false; if (mounted.current) setBusy(false); }
  }

  return <div className={styles.conversation}>
    <header className={styles.conversationHeader}><span className={styles.avatar} aria-hidden="true">{displayName(contact).slice(0, 2).toLocaleUpperCase("tr-TR")}</span><div><h3>{displayName(contact)}</h3><p className="v2-muted">{contact.role === "coach" ? ui("Koçunla iletişimde kal") : ui("Sporcunla iletişimde kal")}</p></div><button className={styles.textButton} type="button" disabled={loading} onClick={() => void load()} aria-label={ui("Konuşmayı yenile")}>{""+ui("Yenile")+""}</button></header>
    {loadError && <div className={styles.chatError}><p className="v2-error" role="alert">{ui(loadError)}</p><button type="button" className="v2-button" onClick={() => void load()}>{""+ui("Tekrar dene")+""}</button></div>}
    <div className={styles.messageHistory} ref={scroll} onScroll={() => { const area = scroll.current; if (area) stickToBottom.current = area.scrollHeight - area.scrollTop - area.clientHeight < 100; }} role="log" aria-label={`${displayName(contact)} · ${ui("ile mesaj geçmişi")}`} aria-live="polite" aria-relevant="additions">
      {hasOlder && <button className={styles.olderMessages} type="button" disabled={loadingOlder} onClick={() => void loadOlder()}>{loadingOlder ? ui("Yükleniyor…") : ui("Önceki mesajları göster")}</button>}
      {loading && <p className="v2-muted" role="status">{""+ui("Mesajlar yükleniyor…")+""}</p>}
      {!loading && !messages.length && !loadError && <div className={styles.chatEmpty}><span className={styles.emptyMessageIcon} aria-hidden="true">✦</span><h3>{""+ui("Konuşmayı başlat.")+""}</h3><p className="v2-muted">{""+ui("Sorularını, gelişimini ve programla ilgili notlarını burada paylaşabilirsin.")+""}</p></div>}
      {messages.map((message, index) => {
        const date = new Date(message.created_at).toLocaleDateString("tr-TR");
        const previousDate = index ? new Date(messages[index - 1].created_at).toLocaleDateString("tr-TR") : "";
        const mine = message.sender_id === userId;
        return <div className={styles.messageGroup} key={message.id}>{date !== previousDate && <div className={styles.messageDate}>{formatDate(message.created_at)}</div>}<article className={`${styles.messageBubble} ${mine ? styles.ownMessage : styles.receivedMessage}`}><p>{message.body}</p><footer><time dateTime={message.created_at}>{new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit" }).format(new Date(message.created_at))}</time>{mine && <span>{message.read_at ? ui("Okundu") : ui("Gönderildi")}</span>}</footer></article></div>;
      })}
    </div>
    {readError && <p className={`v2-muted ${styles.readStatus}`} role="status">{readError}</p>}
    <form className={styles.composer} onSubmit={send}>
      <label className="v2-field"><span className={styles.srOnly}>{displayName(contact)}{" "+ui("için mesajın")+""}</span><textarea className="v2-input" value={draft} onChange={event => { setDraft(event.target.value); setSendError(""); setNotice(""); sendId.current = null; }} placeholder={ui("Mesajını yaz…")} maxLength={4000} rows={3} required disabled={busy} /></label>
      <div className={styles.composerFooter}><span className="v2-muted">{draft.length}/4000</span><button className="v2-button" type="submit" disabled={busy || !draft.trim()}>{busy ? ui("Gönderiliyor…") : ui("Gönder")}</button></div>
      {sendError && <p className="v2-error" role="alert">{ui(sendError)}</p>}<p className={styles.srOnly} role="status">{ui(notice)}</p>
    </form>
  </div>;
}

