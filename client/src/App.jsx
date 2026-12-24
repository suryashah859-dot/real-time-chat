import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import axios from "axios";
import { MessageCircle, Send, LogOut, Search, Users, Zap } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000";
const api = axios.create({ baseURL: `${API}/api` });
const initials = name => (name || "?").slice(0, 1).toUpperCase();
const time = date => new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function Auth({ onAuth }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const submit = async e => {
    e.preventDefault(); setError("");
    try {
      const { data } = await api.post(`/auth/${mode}`, form);
      localStorage.setItem("pulse-session", JSON.stringify(data));
      onAuth(data);
    } catch (err) { setError(err.response?.data?.message || "Unable to connect to the server."); }
  };
  return <main className="auth-page"><div className="auth-card">
    <div className="brand-mark"><Zap size={23}/></div><p className="eyebrow">PULSE MESSENGER</p>
    <h1>{mode === "login" ? "Welcome back." : "Join the conversation."}</h1>
    <p className="muted">Fast, simple conversations that happen in real time.</p>
    <form onSubmit={submit}>
      {mode === "register" && <label>Username<input required minLength="3" placeholder="Your name" value={form.username} onChange={e=>setForm({...form,username:e.target.value})}/></label>}
      <label>Email address<input required type="email" placeholder="you@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
      <label>Password<input required minLength="6" type="password" placeholder="At least 6 characters" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
      {error && <p className="error">{error}</p>}
      <button className="primary full">{mode === "login" ? "Sign in" : "Create account"}</button>
    </form>
    <p className="switch">{mode === "login" ? "New to Pulse?" : "Already have an account?"} <button onClick={()=>{setMode(mode==="login"?"register":"login");setError("");}}>{mode==="login"?"Create an account":"Sign in"}</button></p>
  </div><span className="auth-foot">A little closer, one message at a time.</span></main>;
}

function Chat({ session, onLogout }) {
  const [users, setUsers] = useState([]);
  const [online, setOnline] = useState([]);
  const [active, setActive] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  // Skip records without a username so that one bad record cannot crash the app
const filtered = useMemo(
  () => users.filter(u => u.username?.toLowerCase().includes(search.toLowerCase())),
  [users, search]
);

  useEffect(() => {
    api.defaults.headers.common.Authorization = `Bearer ${session.token}`;
    api.get("/users")
  .then(({ data }) => {
    // Guard against a non-array response, which would crash the contact list
    if (Array.isArray(data)) setUsers(data);
    else {
      console.error("Unexpected /users response:", data);
      setError("Could not load contacts.");
    }
  })
  .catch(() => setError("Could not load contacts."));
    // Vercel needs the WebSocket transport instead of the default long-polling
const socket = io(API, {
  auth: { token: session.token },
  transports: ["websocket"],
});

// Reload history after a reconnect so that no message is missed
socket.on("connect", () => {
  if (active) {
    api.get(`/messages/${active.id}`)
      .then(({ data }) => setMessages(data))
      .catch(() => setError("Could not load conversation."));
  }
});
    socketRef.current = socket;
    socket.on("users:online", setOnline);
    socket.on("message:new", message => {
      setMessages(current => {
        const belongs = active && (
          (message.sender === session.user.id && message.receiver === active.id) ||
          (message.sender === active.id && message.receiver === session.user.id)
        );
        return belongs ? [...current, message] : current;
      });
    });
    socket.on("message:error", data=>setError(data.message));
    return () => socket.disconnect();
  }, [session.token, session.user.id, active?.id]);

  useEffect(() => {
    if (!active) { setMessages([]); return; }
    api.get(`/messages/${active.id}`).then(({data})=>setMessages(data)).catch(()=>setError("Could not load conversation."));
  }, [active?.id]);
  
  useEffect(() => {
  bottomRef.current?.scrollIntoView({ behavior: "smooth" });
}, [messages]);

  const send = e => {
    e.preventDefault();
    if (!draft.trim() || !active) return;
    socketRef.current?.emit("message:send", { receiverId: active.id, text: draft });
    setDraft("");
  };
  return <main className="app-shell">
    <aside className="sidebar">
      <div className="side-top"><div className="brand"><span className="brand-mark small"><Zap size={18}/></span><span>pulse<span className="dot">.</span></span></div><button className="icon-btn" title="Log out" onClick={onLogout}><LogOut size={18}/></button></div>
      <div className="profile"><div className="avatar self">{initials(session.user.username)}</div><div><strong>{session.user.username}</strong><small><i className="online-dot"/> Available</small></div></div>
      <div className="section-label"><span>MESSAGES</span><span className="count">{users.length}</span></div>
      <div className="search-box"><Search size={16}/><input placeholder="Find a person..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <div className="contacts">{filtered.map(user=><button key={user.id} className={`contact ${active?.id===user.id?"selected":""}`} onClick={()=>{setActive(user);setError("");}}>
        <div className="avatar" style={{background:user.avatarColor||"#6c63ff"}}>{initials(user.username)}{online.includes(user.id)&&<i className="presence"/>}</div>
        <div className="contact-info"><strong>{user.username}</strong><small>{online.includes(user.id)?"Online":"Offline"}</small></div>
        <span className={`status ${online.includes(user.id)?"is-online":""}`}/>
      </button>)}
      {filtered.length===0&&<p className="empty-list">No contacts found.</p>}</div>
      <div className="side-bottom"><Users size={16}/> <span>Private conversations</span></div>
    </aside>
    <section className="chat-area">
      {active ? <>
        <header className="chat-header"><div className="avatar" style={{background:active.avatarColor||"#6c63ff"}}>{initials(active.username)}</div><div><strong>{active.username}</strong><small>{online.includes(active.id)?"Active now":"Not currently online"}</small></div><span className="secure-label"><i/> Live connection</span></header>
        <div className="messages">
          <div className="conversation-start"><span>Conversation with {active.username}</span></div>
          {messages.map((m,i)=>{const mine=m.sender===session.user.id;return <div key={m._id||i} className={`message-row ${mine?"mine":""}`}><div className="bubble-wrap"><div className="bubble">{m.text}</div><time>{time(m.createdAt)}</time></div></div>;})}
          {messages.length===0&&<div className="no-messages"><div className="no-message-icon"><MessageCircle size={25}/></div><strong>Say hello to {active.username}</strong><p>Your conversation starts here. Send the first message.</p></div>}
          <div ref={bottomRef}/>
        </div>
        {error&&<p className="inline-error">{error}</p>}
        <form className="composer" onSubmit={send}><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={`Message ${active.username}...`} maxLength="4000"/><button className="send-btn" disabled={!draft.trim()} aria-label="Send message"><Send size={18}/></button></form>
      </> : <div className="welcome"><div className="welcome-icon"><MessageCircle size={34}/></div><p className="eyebrow">YOUR SPACE TO CONNECT</p><h1>Good conversations<br/>start with hello.</h1><p>Choose someone from your contacts to start chatting.</p><div className="welcome-tip"><Zap size={16}/> Messages are delivered instantly</div></div>}
    </section>
  </main>;
}

export default function App() {
  const [session,setSession] = useState(()=>{try{return JSON.parse(localStorage.getItem("pulse-session"));}catch{return null;}});
  const logout=()=>{localStorage.removeItem("pulse-session");setSession(null);};
  return session?.token ? <Chat session={session} onLogout={logout}/> : <Auth onAuth={setSession}/>;
}
