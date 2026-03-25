import { useState, useEffect } from 'react'
import { io } from "socket.io-client"
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

function App() {
  const [count, setCount] = useState(0)
  const [messages, setMessages] = useState<string[]>([])
  const [dashboard, setDashboard] = useState<any>(null);
  const [notifications, setNotifications] = useState<string[]>([]);

  useEffect(() => {
  const socket = io("http://localhost:8000");

  socket.on("connect", () => {
    console.log("Connected:", socket.id);

    // 🔥 role join (change kar sakti ho)
  socket.emit("join", {
  role: "admin",
  userId: 1   // 🔥 apne DB ka actual user id daalo
});

  });

  socket.on("new_event", (data: any) => {
    setMessages((prev) => [...prev, data.message]);
    // 🔥 notification add
    setNotifications((prev) => [data.message, ...prev]);

    // 🔥 auto remove after 3 sec
    setTimeout(() => {
      setNotifications((prev) => prev.slice(0, -1));
    }, 3000);
  });

  // 🔥 missed events (catchup)
  socket.on("old_events", (data: any[]) => {
    const msgs = data.map((e) => e.message);
    setMessages(msgs);
  });

  return () => {
    socket.disconnect();
  };
}, []);

useEffect(() => {
  const token = localStorage.getItem("token");

  fetch("http://localhost:8000/admin-dashboard", {
    headers: {
      Authorization: token || ""
    }
  })
    .then(res => res.json())
    .then(data => {
      setDashboard(data);
    });
}, []);

const cardStyle = {
  flex: 1,
  background: "#f5f5f5",
  padding: "15px",
  borderRadius: "10px",
  textAlign: "center" as const
};

  return (
    <>
      <section id="center">
        <div style={{ position: "fixed", top: 20, right: 20 }}>
          {notifications.map((n, i) => (
            <div
              key={i}
              style={{
                background: "#333",
                color: "#fff",
                padding: "10px 15px",
                marginBottom: "10px",
                borderRadius: "5px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.2)"
              }}
            >
              🔔 {n}
            </div>
          ))}
        </div>
         {/* 🔥 NEW DASHBOARD ADD HERE */}
        <div style={{ marginBottom: "30px" }}>
          <h2>📊 Dashboard</h2>

          <div style={{ display: "flex", gap: "20px" }}>
            <div style={cardStyle}>
              <h4>Projects</h4>
              <p>{dashboard?.totalProjects || 0}</p>
            </div>

            <div style={cardStyle}>
              <h4>Tasks</h4>
              <p>{dashboard?.totalTasks || 0}</p>
            </div>
          </div>
        </div>
        <div>
          <h2>Real-time Messages 🔥</h2>
          {messages.map((msg, index) => (
            <p key={index}>{msg}</p>
          ))}
        </div>
        <div className="hero">
          <img src={heroImg} className="base" width="170" height="179" alt="" />
          <img src={reactLogo} className="framework" alt="React logo" />
          <img src={viteLogo} className="vite" alt="Vite logo" />
        </div>
        <div>
          <h1>Get started</h1>
          <p>
            Edit <code>src/App.tsx</code> and save to test <code>HMR</code>
          </p>
        </div>
        <button
          className="counter"
          onClick={() => setCount((count) => count + 1)}
        >
          Count is {count}
        </button>
      </section>

      <div className="ticks"></div>

      <section id="next-steps">
        <div id="docs">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#documentation-icon"></use>
          </svg>
          <h2>Documentation</h2>
          <p>Your questions, answered</p>
          <ul>
            <li>
              <a href="https://vite.dev/" target="_blank">
                <img className="logo" src={viteLogo} alt="" />
                Explore Vite
              </a>
            </li>
            <li>
              <a href="https://react.dev/" target="_blank">
                <img className="button-icon" src={reactLogo} alt="" />
                Learn more
              </a>
            </li>
          </ul>
        </div>
        <div id="social">
          <svg className="icon" role="presentation" aria-hidden="true">
            <use href="/icons.svg#social-icon"></use>
          </svg>
          <h2>Connect with us</h2>
          <p>Join the Vite community</p>
          <ul>
            <li>
              <a href="https://github.com/vitejs/vite" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#github-icon"></use>
                </svg>
                GitHub
              </a>
            </li>
            <li>
              <a href="https://chat.vite.dev/" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#discord-icon"></use>
                </svg>
                Discord
              </a>
            </li>
            <li>
              <a href="https://x.com/vite_js" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#x-icon"></use>
                </svg>
                X.com
              </a>
            </li>
            <li>
              <a href="https://bsky.app/profile/vite.dev" target="_blank">
                <svg
                  className="button-icon"
                  role="presentation"
                  aria-hidden="true"
                >
                  <use href="/icons.svg#bluesky-icon"></use>
                </svg>
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </section>

      <div className="ticks"></div>
      <section id="spacer"></section>
    </>
  )
}

export default App
