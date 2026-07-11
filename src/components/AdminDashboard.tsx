import React, { useState } from "react";
import {
  Users,
  Building,
  Heart,
  Calendar,
  AlertCircle,
  TrendingUp,
  FileText,
  Plus,
  Compass,
  Search,
  CheckCircle,
  Clock,
  Sparkles,
  MapPin,
  HeartPulse
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line
} from "recharts";
import { Donor, Hospital, BloodRequest, Campaign, Notification } from "../types";

interface AdminDashboardProps {
  dbState: {
    donors: Donor[];
    hospitals: Hospital[];
    requests: BloodRequest[];
    campaigns: Campaign[];
    notifications: Notification[];
  };
  onRefreshDb: () => void;
  onLogout: () => void;
  onOpenAssistant: () => void;
  adminEmail: string;
}

export default function AdminDashboard({
  dbState,
  onRefreshDb,
  onLogout,
  onOpenAssistant,
  adminEmail
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "hospitals" | "donors" | "campaigns" | "reports">("overview");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Campaign creator state
  const [showCreateCamp, setShowCreateCamp] = useState(false);
  const [campForm, setCampForm] = useState({
    title: "",
    description: "",
    location: "",
    city: "Chennai",
    date: ""
  });

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/campaigns/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...campForm,
          organizedBy: "System Administrator"
        })
      });
      if (response.ok) {
        onRefreshDb();
        setCampForm({ title: "", description: "", location: "", city: "Chennai", date: "" });
        setShowCreateCamp(false);
        alert("Campaign created and broadcasted to local donors successfully!");
      }
    } catch (err) {
      alert("Error creating campaign.");
    }
  };

  // Process data for Recharts
  // 1. Blood Group Distribution
  const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  const bloodDistData = bloodGroups.map((group) => {
    const count = dbState.donors.filter((d) => d.bloodGroup === group && d.availability && d.healthStatus === "Healthy").length;
    return { name: group, count };
  });

  // 2. Daily Requests (Mocked over last 5 days)
  const dailyRequestsData = [
    { day: "Jul 4", emergency: 1, critical: 2, normal: 3 },
    { day: "Jul 5", emergency: 2, critical: 1, normal: 4 },
    { day: "Jul 6", emergency: 3, critical: 3, normal: 2 },
    { day: "Jul 7", emergency: 4, critical: 2, normal: 5 },
    { day: "Jul 8", emergency: dbState.requests.filter(r => r.emergencyLevel === "Emergency").length, critical: dbState.requests.filter(r => r.emergencyLevel === "Critical").length, normal: dbState.requests.filter(r => r.emergencyLevel === "Normal").length }
  ];

  // 3. Monthly Donations (Mock trend)
  const monthlyDonationsData = [
    { month: "Jan", units: 12 },
    { month: "Feb", units: 18 },
    { month: "Mar", units: 22 },
    { month: "Apr", units: 15 },
    { month: "May", units: 30 },
    { month: "Jun", units: 38 },
    { month: "Jul", units: dbState.requests.filter(r => r.status === "Completed").length * 3 + 10 } // active units approx
  ];

  const COLORS = ["#ef4444", "#f87171", "#dc2626", "#fca5a5", "#b91c1c", "#fee2e2", "#991b1b", "#7f1d1d"];

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-800 dark:text-zinc-100 transition-colors duration-300">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-white dark:bg-zinc-900 border-r border-slate-200/80 dark:border-zinc-800/80 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-200/50 dark:border-zinc-800/50 flex items-center gap-3">
          <div className="p-2 bg-red-600 rounded-xl text-white">
            <HeartPulse className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-display font-black text-slate-900 dark:text-white tracking-wider block">CONNECT ADM</span>
            <span className="text-[9px] uppercase font-mono tracking-widest text-red-500 font-bold">Tamil Nadu Coordinator</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          <button
            id="admin-nav-overview"
            onClick={() => setActiveTab("overview")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "overview"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <Compass className="w-5 h-5" />
            Control Overview
          </button>
          <button
            id="admin-nav-hospitals"
            onClick={() => setActiveTab("hospitals")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "hospitals"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <Building className="w-5 h-5" />
            Manage Hospitals
          </button>
          <button
            id="admin-nav-donors"
            onClick={() => setActiveTab("donors")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "donors"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <Users className="w-5 h-5" />
            Manage Donors
          </button>
          <button
            id="admin-nav-campaigns"
            onClick={() => setActiveTab("campaigns")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "campaigns"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <Calendar className="w-5 h-5" />
            Campaigns Drive
          </button>
          <button
            id="admin-nav-reports"
            onClick={() => setActiveTab("reports")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold transition-all ${
              activeTab === "reports"
                ? "bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800/50 text-slate-600 dark:text-zinc-400"
            }`}
          >
            <FileText className="w-5 h-5" />
            Analytics Reports
          </button>
        </nav>

        <div className="p-4 border-t border-slate-200/50 dark:border-zinc-800/50 space-y-3">
          <button
            id="admin-ai-button"
            onClick={onOpenAssistant}
            className="w-full py-2.5 px-3 bg-gradient-to-r from-red-600 to-rose-600 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-red-500/10 active:scale-98 transition-all hover:brightness-110"
          >
            <Sparkles className="w-4 h-4 animate-spin-slow" />
            Consult Coordinator AI
          </button>
          <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50">
            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-zinc-800 flex items-center justify-center font-bold text-xs">
              AD
            </div>
            <div className="overflow-hidden">
              <span className="text-xs font-bold block text-slate-900 dark:text-white truncate">Administrator</span>
              <span className="text-[10px] text-slate-400 truncate block">{adminEmail}</span>
            </div>
          </div>
          <button
            id="admin-logout-btn"
            onClick={onLogout}
            className="w-full py-2 px-3 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 rounded-xl text-xs font-semibold border border-red-200/50 dark:border-red-900/50 transition-all"
          >
            Logout Session
          </button>
        </div>
      </aside>

      {/* Main content body */}
      <main className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* Header toolbar */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-4 rounded-3xl shadow-sm">
          <div>
            <h1 className="text-xl font-display font-bold text-slate-950 dark:text-white capitalize">
              {activeTab} Management Workspace
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">Control panel for matching agents and regional compliance.</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onRefreshDb}
              className="px-3.5 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-200 text-xs font-semibold rounded-xl transition-all"
            >
              Sync Database
            </button>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Donors</span>
                    <span className="text-3xl font-display font-bold text-slate-950 dark:text-white mt-1 block">
                      {dbState.donors.length}
                    </span>
                  </div>
                  <div className="p-3 bg-red-100 dark:bg-red-950/30 text-red-600 rounded-2xl">
                    <Users className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-green-500">
                  <span className="font-bold">Active registry:</span>
                  <span className="text-slate-500 dark:text-zinc-400">
                    {dbState.donors.filter((d) => d.availability && d.healthStatus === "Healthy").length} fully eligible
                  </span>
                </div>
              </div>

              <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Active Blood Requests</span>
                    <span className="text-3xl font-display font-bold text-slate-950 dark:text-white mt-1 block">
                      {dbState.requests.filter((r) => r.status !== "Completed").length}
                    </span>
                  </div>
                  <div className="p-3 bg-orange-100 dark:bg-orange-950/30 text-orange-600 rounded-2xl">
                    <Clock className="w-5 h-5 animate-pulse" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-orange-600">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span className="font-bold">Urgent requirements:</span>
                  <span className="text-slate-500 dark:text-zinc-400">
                    {dbState.requests.filter((r) => r.status === "Pending").length} waiting match
                  </span>
                </div>
              </div>

              <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Hospitals Registered</span>
                    <span className="text-3xl font-display font-bold text-slate-950 dark:text-white mt-1 block">
                      {dbState.hospitals.length}
                    </span>
                  </div>
                  <div className="p-3 bg-blue-100 dark:bg-blue-950/30 text-blue-600 rounded-2xl">
                    <Building className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-blue-500">
                  <span className="font-bold">Regional hubs:</span>
                  <span className="text-slate-500 dark:text-zinc-400">Tamil Nadu State Medical Association</span>
                </div>
              </div>

              <div className="glass-card p-5 rounded-3xl relative overflow-hidden">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Emergency Cleared</span>
                    <span className="text-3xl font-display font-bold text-slate-950 dark:text-white mt-1 block">
                      {dbState.requests.filter((r) => r.status === "Completed").length}
                    </span>
                  </div>
                  <div className="p-3 bg-green-100 dark:bg-green-950/30 text-green-600 rounded-2xl">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-1.5 text-xs text-green-600">
                  <span className="font-bold">Life Saving Ratio:</span>
                  <span className="text-slate-500 dark:text-zinc-400">100% successful coordination</span>
                </div>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Blood Group Distribution (Bar chart) */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm lg:col-span-2">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white">Active Blood Supply Registry</h3>
                    <p className="text-[11px] text-slate-400">Available and healthy compatible donors grouped by antigens</p>
                  </div>
                  <div className="px-2 py-1 bg-red-100 dark:bg-red-950/20 text-red-600 text-[10px] font-bold rounded-lg uppercase tracking-wide">
                    Live Registry
                  </div>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={bloodDistData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="name" fontSize={11} stroke="#888888" />
                      <YAxis fontSize={11} stroke="#888888" />
                      <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '12px' }} />
                      <Bar dataKey="count" fill="#ef4444" radius={[4, 4, 0, 0]}>
                        {bloodDistData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Monthly Donations Line Chart */}
              <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white">Monthly Donations Completed</h3>
                    <p className="text-[11px] text-slate-400">Total blood units routed to hospitals</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-red-500" />
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyDonationsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                      <XAxis dataKey="month" fontSize={11} stroke="#888888" />
                      <YAxis fontSize={11} stroke="#888888" />
                      <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '12px' }} />
                      <Line type="monotone" dataKey="units" stroke="#ef4444" strokeWidth={3} dot={{ fill: '#ef4444', r: 4 }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Bottom panel: Recent alerts log */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm">
              <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                Emergency Incident alerts & notifications
              </h3>
              <div className="space-y-3">
                {dbState.notifications.filter(n => n.role === "admin").slice(0, 5).map((notif) => (
                  <div key={notif.id} className="flex items-start gap-3 p-3 bg-slate-50 dark:bg-zinc-950 rounded-2xl border border-slate-200/50 dark:border-zinc-800/50">
                    <div className="p-2 bg-red-100 dark:bg-red-950/30 text-red-600 rounded-xl mt-0.5">
                      <Heart className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{notif.title}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">{notif.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* MANAGE HOSPITALS TAB */}
        {activeTab === "hospitals" && (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-3xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
              <div>
                <h3 className="font-display font-bold text-base text-slate-950 dark:text-white">Authorized Medical Centers</h3>
                <p className="text-xs text-slate-400 mt-0.5">Hospitals holding access key cards to the matching agents grid.</p>
              </div>
              <div className="relative w-full sm:w-64">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Search hospitals..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-zinc-800/80 text-xs font-semibold text-slate-400">
                    <th className="pb-3 font-bold uppercase tracking-wider">Hospital Name</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Address & Location</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Contact Person</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Phone / Email</th>
                    <th className="pb-3 font-bold uppercase tracking-wider text-right">Emergency Queue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/50 text-xs">
                  {dbState.hospitals
                    .filter((h) => h.hospitalName.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((hosp) => {
                      const activeHospReqs = dbState.requests.filter((r) => r.hospitalId === hosp.id && r.status !== "Completed").length;
                      return (
                        <tr key={hosp.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/10">
                          <td className="py-4 font-bold text-slate-900 dark:text-white">{hosp.hospitalName}</td>
                          <td className="py-4">
                            <span className="block text-slate-700 dark:text-zinc-300">{hosp.address}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{hosp.location}, {hosp.city}</span>
                          </td>
                          <td className="py-4 text-slate-600 dark:text-zinc-400 font-medium">{hosp.contactPerson}</td>
                          <td className="py-4">
                            <span className="block text-slate-700 dark:text-zinc-300">{hosp.phone}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{hosp.email}</span>
                          </td>
                          <td className="py-4 text-right">
                            <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              activeHospReqs > 0
                                ? "bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-400 animate-pulse"
                                : "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400"
                            }`}>
                              {activeHospReqs} Active Requests
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MANAGE DONORS TAB */}
        {activeTab === "donors" && (
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-3xl p-6 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
              <div>
                <h3 className="font-display font-bold text-base text-slate-950 dark:text-white">Certified Donors Directory</h3>
                <p className="text-xs text-slate-400 mt-0.5">Verify donor profiles, health, age limits, and compatibility scores.</p>
              </div>
              <div className="relative w-full sm:w-64">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Search by name or blood group..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200/80 dark:border-zinc-800/80 text-xs font-semibold text-slate-400">
                    <th className="pb-3 font-bold uppercase tracking-wider">Donor Name</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Blood Type</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Health Status</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Last Donation</th>
                    <th className="pb-3 font-bold uppercase tracking-wider">Contact & Area</th>
                    <th className="pb-3 font-bold uppercase tracking-wider text-right">Eligibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/50 text-xs">
                  {dbState.donors
                    .filter((d) => d.name.toLowerCase().includes(searchQuery.toLowerCase()) || d.bloodGroup.toLowerCase().includes(searchQuery.toLowerCase()))
                    .map((donor) => {
                      // Check eligibility (age, health status, and safe donation interval)
                      const daysSince = Math.ceil(Math.abs(new Date().getTime() - new Date(donor.lastDonationDate).getTime()) / (1000 * 60 * 60 * 24));
                      const isHealthy = donor.healthStatus.toLowerCase() === "healthy";
                      const isAgeOk = donor.age >= 18 && donor.age <= 65;
                      const isIntervalOk = daysSince >= 56;
                      const isEligible = donor.availability && isHealthy && isAgeOk && isIntervalOk;

                      return (
                        <tr key={donor.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/10">
                          <td className="py-4">
                            <span className="font-bold text-slate-900 dark:text-white block">{donor.name}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{donor.age} yrs • {donor.gender}</span>
                          </td>
                          <td className="py-4">
                            <span className="px-2.5 py-1 bg-red-100 dark:bg-red-950/40 text-red-600 dark:text-red-400 font-extrabold rounded-lg text-[10px]">
                              Type {donor.bloodGroup}
                            </span>
                          </td>
                          <td className="py-4">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                              isHealthy ? "bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400" : "bg-yellow-50 text-yellow-600 dark:bg-yellow-950/20 dark:text-yellow-400"
                            }`}>
                              {donor.healthStatus}
                            </span>
                          </td>
                          <td className="py-4 text-slate-600 dark:text-zinc-400">
                            <span className="block">{donor.lastDonationDate}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{daysSince} days ago</span>
                          </td>
                          <td className="py-4">
                            <span className="block text-slate-700 dark:text-zinc-300">{donor.phone}</span>
                            <span className="text-[10px] text-slate-400 block mt-0.5">{donor.location}, {donor.city}</span>
                          </td>
                          <td className="py-4 text-right">
                            <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                              isEligible
                                ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400"
                                : "bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-400"
                            }`}>
                              {isEligible ? "ELIGIBLE" : "INELIGIBLE"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CAMPAIGNS TAB */}
        {activeTab === "campaigns" && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-6 rounded-3xl shadow-sm">
              <div>
                <h3 className="font-display font-bold text-base text-slate-950 dark:text-white">Tamil Nadu Blood Campaigns Drives</h3>
                <p className="text-xs text-slate-400 mt-0.5">Broadcast and coordinate community blood donation drives directly to local donors.</p>
              </div>
              <button
                id="create-camp-btn"
                onClick={() => setShowCreateCamp(!showCreateCamp)}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-red-500/10 active:scale-98 transition-all shrink-0"
              >
                <Plus className="w-4 h-4" />
                Schedule Campaign Drive
              </button>
            </div>

            {showCreateCamp && (
              <form onSubmit={handleCreateCampaign} className="bg-white dark:bg-zinc-900 border border-red-100 dark:border-red-950 p-6 rounded-3xl shadow-lg space-y-4 max-w-xl animate-fade-in">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Calendar className="w-5 h-5 text-red-600" />
                  Schedule New Drive & Send Broadcast Push
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Campaign Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Autumn Harvest Life Blood Drive"
                      value={campForm.title}
                      onChange={(e) => setCampForm({ ...campForm, title: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Description & Motivation</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Join Chennai's community to support peak trauma units..."
                      value={campForm.description}
                      onChange={(e) => setCampForm({ ...campForm, description: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Street Location</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. UW Red Square"
                      value={campForm.location}
                      onChange={(e) => setCampForm({ ...campForm, location: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Target Date</label>
                    <input
                      type="date"
                      required
                      value={campForm.date}
                      onChange={(e) => setCampForm({ ...campForm, date: e.target.value })}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs"
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateCamp(false)}
                    className="px-4 py-2 bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 rounded-xl text-xs font-semibold hover:bg-slate-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-500/10 transition-all"
                  >
                    Broadcast Launch
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dbState.campaigns.map((camp) => (
                <div key={camp.id} className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-5 rounded-3xl shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start gap-4">
                      <h4 className="font-display font-bold text-sm text-slate-900 dark:text-white leading-snug">{camp.title}</h4>
                      <span className="px-2.5 py-1 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 text-[10px] font-extrabold rounded-lg shrink-0">
                        {camp.date}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 mt-2 leading-relaxed">{camp.description}</p>
                    <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-4">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{camp.location}, {camp.city}</span>
                    </div>
                  </div>
                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-zinc-800/50 flex justify-between items-center text-xs">
                    <span className="text-slate-500 dark:text-zinc-400 font-medium">Organized by: <strong className="text-slate-800 dark:text-zinc-200 font-bold">{camp.organizedBy}</strong></span>
                    <span className="px-3 py-1 bg-green-50 dark:bg-green-950/20 border border-green-100 dark:border-green-900/30 text-green-600 dark:text-green-400 rounded-xl font-bold font-mono">
                      {camp.donorsRegistered} Registered Vol
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* REPORTS TAB */}
        {activeTab === "reports" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 p-6 rounded-3xl shadow-sm">
              <h3 className="font-display font-bold text-base text-slate-950 dark:text-white mb-2">Regional Operational Analytics Report</h3>
              <p className="text-xs text-slate-400">Comprehensive overview of blood inventory supply levels, emergency logistics queues, and donor demographics.</p>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Matched Turnaround</span>
                  <span className="text-xl font-display font-black text-slate-900 dark:text-white block mt-1">~12.4 minutes</span>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">Average time from hospital filing to donor acceptance via AI Agents.</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Top Recipient Demand</span>
                  <span className="text-xl font-display font-black text-red-600 dark:text-red-400 block mt-1">Type O Negative</span>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">Accounting for 45% of critical trauma emergency requests.</p>
                </div>
                <div className="p-4 bg-slate-50 dark:bg-zinc-950 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">Top Supporting Hub</span>
                  <span className="text-xl font-display font-black text-slate-900 dark:text-white block mt-1">Chennai Central Sector</span>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">Chennai neighborhood with the highest density of active available donors.</p>
                </div>
              </div>
            </div>

            {/* Simulated report table for performance */}
            <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-zinc-800/50 rounded-3xl p-6 shadow-sm">
              <h4 className="font-display font-bold text-sm text-slate-950 dark:text-white mb-4">Life-Saving Performance Matrix (Active Requests Logs)</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-zinc-800/80 text-slate-400 font-semibold">
                      <th className="pb-3 font-bold uppercase">Patient ID / Case</th>
                      <th className="pb-3 font-bold uppercase">Emergency Level</th>
                      <th className="pb-3 font-bold uppercase">Antigen Group</th>
                      <th className="pb-3 font-bold uppercase">Units Demanded</th>
                      <th className="pb-3 font-bold uppercase">Routing Hospital</th>
                      <th className="pb-3 font-bold uppercase text-right">Matching Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/50">
                    {dbState.requests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/10">
                        <td className="py-3 font-bold text-slate-900 dark:text-white">
                          <span className="block">{req.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-mono block mt-0.5">{req.id}</span>
                        </td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            req.emergencyLevel === "Emergency"
                              ? "bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400"
                              : req.emergencyLevel === "Critical"
                              ? "bg-orange-100 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400"
                              : "bg-slate-100 text-slate-500 dark:bg-zinc-800"
                          }`}>
                            {req.emergencyLevel}
                          </span>
                        </td>
                        <td className="py-3 font-extrabold text-red-600 dark:text-red-400">{req.bloodGroup}</td>
                        <td className="py-3 font-mono font-bold text-slate-900 dark:text-white">{req.unitsRequired} Units</td>
                        <td className="py-3 text-slate-700 dark:text-zinc-300 font-medium">{req.hospitalName}</td>
                        <td className="py-3 text-right">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                            req.status === "Completed"
                              ? "bg-green-100 text-green-700 dark:bg-green-950/30 dark:text-green-400"
                              : req.status === "Matched"
                              ? "bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400 animate-pulse"
                              : "bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400"
                          }`}>
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
