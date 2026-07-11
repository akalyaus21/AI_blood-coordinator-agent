import React, { useState, useEffect } from "react";
import {
  Heart,
  HeartPulse,
  Sun,
  Moon,
  Sparkles,
  Bell,
  LogOut,
  X,
  MessageSquare,
  Bot
} from "lucide-react";
import Login from "./components/Login";
import Register from "./components/Register";
import AdminDashboard from "./components/AdminDashboard";
import HospitalDashboard from "./components/HospitalDashboard";
import DonorDashboard from "./components/DonorDashboard";
import AiChatDrawer from "./components/AiChatDrawer";

export default function App() {
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem("blood_connect_session");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });
  const [screen, setScreen] = useState<"login" | "register" | "dashboard">(() => {
    const saved = localStorage.getItem("blood_connect_session");
    return saved ? "dashboard" : "login";
  });
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  // Database synchronizer state
  const [dbState, setDbState] = useState<{
    donors: any[];
    hospitals: any[];
    requests: any[];
    campaigns: any[];
    notifications: any[];
  }>({
    donors: [],
    hospitals: [],
    requests: [],
    campaigns: [],
    notifications: []
  });

  // Fetch full state from server
  const fetchDbState = async () => {
    try {
      const response = await fetch("/api/db/state");
      const data = await response.json();
      setDbState(data);
    } catch (error) {
      console.error("Error synchronizing database state:", error);
    }
  };

  // Poll database state periodically to keep dashboards live (real-time experience)
  useEffect(() => {
    fetchDbState();
    const interval = setInterval(fetchDbState, 8000);
    return () => clearInterval(interval);
  }, []);

  // Handle dark mode side effects
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  const handleLoginSuccess = (loggedInUser: any) => {
    setUser(loggedInUser);
    localStorage.setItem("blood_connect_session", JSON.stringify(loggedInUser));
    setScreen("dashboard");
    fetchDbState();
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("blood_connect_session");
    setScreen("login");
    setIsAssistantOpen(false);
    setShowNotifPanel(false);
  };

  const handleMarkNotificationsRead = async () => {
    if (!user) return;
    try {
      await fetch("/api/notifications/read", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          targetId: user.id === "admin" ? "admin" : user.id,
          role: user.role
        })
      });
      fetchDbState();
    } catch (err) {
      console.error(err);
    }
  };

  // Filter relevant notifications for current logged-in user
  const myNotifications = dbState.notifications.filter((n) => {
    if (!user) return false;
    if (user.role === "admin") return n.role === "admin";
    if (user.role === "hospital") return n.role === "hospital" && n.targetId === user.id;
    if (user.role === "donor") return n.role === "donor" && n.targetId === user.id;
    return false;
  });

  const unreadCount = myNotifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 transition-colors duration-300">
      {/* Dynamic Header (Top Navigation Panel) */}
      <header className="sticky top-0 z-40 w-full glass-panel border-b border-slate-200/50 dark:border-zinc-800/50 px-6 py-4 flex items-center justify-between shadow-sm transition-colors">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-600 shadow-md shadow-red-500/10 flex items-center justify-center text-white shrink-0">
            <HeartPulse className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h2 className="font-display font-black text-slate-900 dark:text-white leading-none tracking-tight text-sm">
              AI Blood Connect
            </h2>
            <span className="text-[10px] text-slate-400 font-mono block mt-1 tracking-wider uppercase font-bold">
              Emergency Matching Core
            </span>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="flex items-center gap-3">
          {/* Dark Mode toggle button */}
          <button
            id="theme-toggle-btn"
            onClick={() => setIsDarkMode(!isDarkMode)}
            className="p-2 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-xl hover:scale-105 active:scale-95 transition-all shadow-sm"
            title="Toggle Visual Theme"
          >
            {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>

          {user && (
            <>
              {/* Notification bell hub */}
              <div className="relative">
                <button
                  id="notif-bell-btn"
                  onClick={() => {
                    setShowNotifPanel(!showNotifPanel);
                    if (!showNotifPanel) {
                      handleMarkNotificationsRead();
                    }
                  }}
                  className="p-2 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white bg-slate-100 dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-xl hover:scale-105 active:scale-95 transition-all shadow-sm"
                >
                  <Bell className="w-4.5 h-4.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-[10px] font-black text-white rounded-full flex items-center justify-center border border-white dark:border-zinc-950 animate-bounce">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Dropdown notification panel */}
                {showNotifPanel && (
                  <div className="absolute right-0 mt-3 w-80 glass-panel border border-slate-200/80 dark:border-zinc-800/80 p-4 rounded-3xl shadow-2xl z-50 space-y-3 animate-fade-in text-xs">
                    <div className="flex justify-between items-center border-b border-slate-200/50 dark:border-zinc-800/50 pb-2">
                      <span className="font-bold text-slate-900 dark:text-white">Recent Security Notifications</span>
                      <button
                        onClick={() => setShowNotifPanel(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {myNotifications.length === 0 ? (
                        <p className="text-slate-400 text-center py-6">No recent alerts in this hub.</p>
                      ) : (
                        myNotifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-2.5 rounded-2xl border transition-all ${
                              notif.isRead
                                ? "bg-slate-50/50 dark:bg-zinc-950/20 border-slate-100 dark:border-zinc-800/40 text-slate-500"
                                : "bg-red-50/30 dark:bg-red-950/5 border-red-100/50 dark:border-red-900/20 text-slate-900 dark:text-white"
                            }`}
                          >
                            <span className="font-bold block">{notif.title}</span>
                            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1">{notif.message}</p>
                            <span className="text-[9px] text-slate-400 font-mono block mt-1.5 text-right">
                              {new Date(notif.createdAt).toLocaleTimeString()}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Chat trigger */}
              <button
                id="header-ai-assistant-btn"
                onClick={() => setIsAssistantOpen(!isAssistantOpen)}
                className="flex items-center gap-2 px-3 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/15 transition-all hover:scale-102 active:scale-98 shrink-0"
              >
                <Bot className="w-4 h-4" />
                <span>Coordinator Chat</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main View Manager */}
      <div className="flex-1 flex flex-col">
        {screen === "login" && (
          <Login
            onLoginSuccess={handleLoginSuccess}
            onNavigateToRegister={() => setScreen("register")}
          />
        )}

        {screen === "register" && (
          <Register
            onNavigateToLogin={() => setScreen("login")}
            onRegisterSuccess={handleLoginSuccess}
          />
        )}

        {screen === "dashboard" && user && (
          <div className="flex-1 flex flex-col">
            {user.role === "admin" && (
              <AdminDashboard
                dbState={dbState}
                onRefreshDb={fetchDbState}
                onLogout={handleLogout}
                onOpenAssistant={() => setIsAssistantOpen(true)}
                adminEmail={user.email}
              />
            )}

            {user.role === "hospital" && (
              <HospitalDashboard
                hospitalUser={user}
                dbState={dbState}
                onRefreshDb={fetchDbState}
                onLogout={handleLogout}
                onOpenAssistant={() => setIsAssistantOpen(true)}
              />
            )}

            {user.role === "donor" && (
              <DonorDashboard
                donorUser={user}
                dbState={dbState}
                onRefreshDb={fetchDbState}
                onLogout={handleLogout}
                onOpenAssistant={() => setIsAssistantOpen(true)}
              />
            )}
          </div>
        )}
      </div>

      {/* Global AI Coordinator Chat Drawer */}
      {user && (
        <AiChatDrawer
          isOpen={isAssistantOpen}
          onClose={() => setIsAssistantOpen(false)}
          role={user.role}
          userId={user.id}
        />
      )}
    </div>
  );
}
