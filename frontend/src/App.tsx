import React, { useEffect, useState } from "react";
import "./App.css";

type View = "home" | "login" | "register";

interface UserInfo {
  name: string;
  email: string;
}

// URL base của backend để gọi API auth.
// Mặc định trỏ tới Next.js backend chạy tại http://localhost:3000.
// Nếu bạn đổi port backend, hãy sửa REACT_APP_API_BASE trong file .env của frontend.
const API_BASE =
  (process.env.REACT_APP_API_BASE as string | undefined) || "http://localhost:3000/api";

const App: React.FC = () => {
  const [view, setView] = useState<View>("home");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<UserInfo | null>(null);

  // Khi load lại trang, nếu trong localStorage vẫn còn token hợp lệ thì tự khôi phục trạng thái đăng nhập.
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const [, payloadBase64] = token.split(".");
      if (!payloadBase64) return;

      const payloadJson = atob(payloadBase64.replace(/-/g, "+").replace(/_/g, "/"));
      const payload = JSON.parse(payloadJson) as {
        email?: string;
        name?: string;
        exp?: number;
      };

      // Nếu token đã hết hạn thì xoá luôn.
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem("token");
        return;
      }

      if (payload.email && payload.name) {
        setUser({ name: payload.name, email: payload.email });
      }
    } catch {
      // Token không hợp lệ thì xoá.
      localStorage.removeItem("token");
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setView("home");
  };

  return (
    <div className="app-root">
      <Navbar
        currentView={view}
        setView={setView}
        user={user}
        onLogout={handleLogout}
      />
      <main className="main-content">
        {view === "home" && <Home user={user} />}
        {view === "login" && (
          <AuthForm
            mode="login"
            setView={setView}
            setUser={setUser}
            setError={setError}
            setLoading={setLoading}
          />
        )}
        {view === "register" && (
          <AuthForm
            mode="register"
            setView={setView}
            setUser={setUser}
            setError={setError}
            setLoading={setLoading}
          />
        )}
        {loading && <div className="global-message">Đang xử lý...</div>}
        {error && <div className="global-message error">{error}</div>}
      </main>
    </div>
  );
};

interface NavbarProps {
  currentView: View;
  setView: (v: View) => void;
  user: UserInfo | null;
  onLogout: () => void;
}

const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setView,
  user,
  onLogout,
}) => {
  return (
    <header className="navbar">
      <div className="navbar-left" onClick={() => setView("home")}>
        <span className="logo-mark">T</span>
        <span className="logo-text">TicketBox Clone</span>
      </div>
      <nav className="navbar-right">
        <button
          className={`nav-link ${currentView === "home" ? "active" : ""}`}
          onClick={() => setView("home")}
        >
          TicketFast
        </button>
        {!user && (
          <>
            <button
              className={`nav-link ${currentView === "login" ? "active" : ""}`}
              onClick={() => setView("login")}
            >
              Đăng nhập
            </button>
            <button
              className={`btn primary ${
                currentView === "register" ? "active" : ""
              }`}
              onClick={() => setView("register")}
            >
              Đăng ký
            </button>
          </>
        )}
        {user && (
          <div className="user-area">
            <span className="user-name">Xin chào, {user.name}</span>
            <button className="btn outline" onClick={onLogout}>
              Đăng xuất
            </button>
          </div>
        )}
      </nav>
    </header>
  );
};

interface AuthFormProps {
  mode: "login" | "register";
  setView: (v: View) => void;
  setUser: (u: UserInfo) => void;
  setError: (e: string | null) => void;
  setLoading: (v: boolean) => void;
}

const AuthForm: React.FC<AuthFormProps> = ({
  mode,
  setView,
  setUser,
  setError,
  setLoading,
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;

      const body: any = { email, password };
      if (mode === "register") {
        body.name = name;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Có lỗi xảy ra");
      }

      if (data.token && data.user) {
        localStorage.setItem("token", data.token);
        setUser({ name: data.user.name, email: data.user.email });
        setView("home");
      }
    } catch (err: any) {
      setError(err.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="auth-section">
      <div className="auth-card">
        <h1>{mode === "login" ? "Đăng nhập" : "Đăng ký tài khoản"}</h1>
        <p className="subtitle">
          {mode === "login"
            ? "Đăng nhập để đặt vé và quản lý đơn hàng của bạn."
            : "Tạo tài khoản để bắt đầu đặt vé sự kiện yêu thích."}
        </p>
        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" && (
            <div className="form-group">
              <label>Họ và tên</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập họ tên của bạn"
                required
              />
            </div>
          )}
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div className="form-group">
            <label>Mật khẩu</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>
          <button type="submit" className="btn primary full-width">
            {mode === "login" ? "Đăng nhập" : "Đăng ký"}
          </button>
        </form>
        <p className="switch-text">
          {mode === "login" ? (
            <>
              Chưa có tài khoản?{" "}
              <button
                type="button"
                className="link-button"
                onClick={() => setView("register")}
              >
                Đăng ký ngay
              </button>
            </>
          ) : (
            <>
              Đã có tài khoản?{" "}
              <button
                type="button"
                className="link-button"
                onClick={() => setView("login")}
              >
                Đăng nhập
              </button>
            </>
          )}
        </p>
      </div>
    </section>
  );
};

interface HomeProps {
  user: UserInfo | null;
}

const Home: React.FC<HomeProps> = ({ user }) => {
  const events = [
    {
      id: 1,
      title: "Concert Live 2025 - Hà Nội",
      location: "Trung tâm Hội nghị Quốc gia",
      date: "12/01/2025",
      thumbnail:
        "https://images.pexels.com/photos/1190298/pexels-photo-1190298.jpeg?auto=compress&cs=tinysrgb&w=1200",
      tag: "Music",
    },
    {
      id: 2,
      title: "Tech Summit Vietnam",
      location: "SECC - TP. Hồ Chí Minh",
      date: "25/02/2025",
      thumbnail:
        "https://images.pexels.com/photos/1181396/pexels-photo-1181396.jpeg?auto=compress&cs=tinysrgb&w=1200",
      tag: "Conference",
    },
    {
      id: 3,
      title: "Stand-up Comedy Night",
      location: "Nhà hát Thành phố",
      date: "08/03/2025",
      thumbnail:
        "https://images.pexels.com/photos/799091/pexels-photo-799091.jpeg?auto=compress&cs=tinysrgb&w=1200",
      tag: "Comedy",
    },
  ];

  return (
    <div className="home">
      <section className="hero">
        <div className="hero-content">
          <h1>Đặt vé sự kiện nhanh chóng, trải nghiệm như Ticketbox</h1>
          <p>
            Khám phá hàng trăm sự kiện âm nhạc, hội thảo, workshop và hơn thế
            nữa. Đặt vé chỉ với vài bước đơn giản.
          </p>
          <div className="hero-actions">
            <button className="btn primary">Khám phá sự kiện</button>
            <button className="btn outline">Tổ chức sự kiện</button>
          </div>
          {user && (
            <p className="welcome-text">
              Bạn đang đăng nhập với email <strong>{user.email}</strong>.
            </p>
          )}
        </div>
        <div className="hero-banner" />
      </section>

      <section className="event-section">
        <div className="section-header">
          <h2>Sự kiện nổi bật</h2>
          <button className="link-button">Xem tất cả</button>
        </div>
        <div className="event-grid">
          {events.map((event) => (
            <article key={event.id} className="event-card">
              <div
                className="event-thumb"
                style={{ backgroundImage: `url(${event.thumbnail})` }}
              >
                <span className="event-tag">{event.tag}</span>
              </div>
              <div className="event-body">
                <h3>{event.title}</h3>
                <p className="event-meta">{event.location}</p>
                <p className="event-meta">{event.date}</p>
                <button className="btn small full-width">Đặt vé ngay</button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default App;
