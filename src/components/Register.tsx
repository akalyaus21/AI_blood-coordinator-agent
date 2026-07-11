import React, { useState, useEffect, useRef } from "react";
import { HeartPulse, User, Building, ArrowLeft, CheckCircle2, MapPin, Navigation, Locate, Lock, Eye, EyeOff } from "lucide-react";
import { BloodGroup } from "../types";

interface RegisterProps {
  onNavigateToLogin: () => void;
  onRegisterSuccess: (user: any) => void;
}

// Complete list of 20 requested Tamil Nadu cities
const CITIES = [
  "Chennai", "Coimbatore", "Madurai", "Trichy", "Salem", 
  "Tirunelveli", "Vellore", "Tuticorin", "Thanjavur", "Dindigul", 
  "Ranipet", "Sivakasi", "Karur", "Hosur", "Nagercoil", 
  "Kancheepuram", "Tiruvannamalai", "Kumbakonam", "Ooty", "Neyveli"
];

// Coordinate mapping and neighborhood landmarks for realistic offline coordinate adjustments
const CITY_GEODATA: Record<string, { lat: number; lng: number; landmarks: Array<{ name: string; x: number; y: number }> }> = {
  Chennai: {
    lat: 13.0827,
    lng: 80.2707,
    landmarks: [
      { name: "Marina Beach", x: 230, y: 80 },
      { name: "Guindy National Park", x: 80, y: 150 },
      { name: "T. Nagar Market", x: 130, y: 100 },
      { name: "Central Station", x: 170, y: 40 }
    ]
  },
  Coimbatore: {
    lat: 11.0168,
    lng: 76.9558,
    landmarks: [
      { name: "RS Puram", x: 70, y: 110 },
      { name: "Gandhipuram", x: 150, y: 90 },
      { name: "Peelamedu Airport", x: 240, y: 70 },
      { name: "Singanallur", x: 210, y: 150 }
    ]
  },
  Madurai: {
    lat: 9.9252,
    lng: 78.1198,
    landmarks: [
      { name: "Meenakshi Temple", x: 150, y: 100 },
      { name: "Mattuthavani", x: 220, y: 60 },
      { name: "Thirupparankundram", x: 70, y: 160 },
      { name: "Anna Nagar", x: 200, y: 110 }
    ]
  },
  Trichy: {
    lat: 10.7905,
    lng: 78.7047,
    landmarks: [
      { name: "Rockfort Temple", x: 150, y: 80 },
      { name: "Srirangam", x: 150, y: 30 },
      { name: "BHEL Township", x: 240, y: 130 },
      { name: "Cantonment", x: 110, y: 140 }
    ]
  },
  Salem: {
    lat: 11.6643,
    lng: 78.1460,
    landmarks: [
      { name: "Five Roads", x: 130, y: 100 },
      { name: "Yercaud Foot", x: 180, y: 30 },
      { name: "Steel Plant", x: 50, y: 130 },
      { name: "Ammapet", x: 220, y: 110 }
    ]
  },
  Tirunelveli: {
    lat: 8.7139,
    lng: 77.7567,
    landmarks: [
      { name: "Nellaiyappar Kovil", x: 130, y: 100 },
      { name: "Palayamkottai", x: 210, y: 130 },
      { name: "Tamirabarani River", x: 150, y: 110 },
      { name: "New Bus Stand", x: 70, y: 90 }
    ]
  },
  Vellore: {
    lat: 12.9165,
    lng: 79.1325,
    landmarks: [
      { name: "Vellore Fort", x: 150, y: 100 },
      { name: "VIT Campus", x: 220, y: 50 },
      { name: "CMC Hospital", x: 150, y: 120 },
      { name: "Katpadi Jn", x: 150, y: 30 }
    ]
  },
  Tuticorin: {
    lat: 8.7642,
    lng: 78.1348,
    landmarks: [
      { name: "VOC Port Area", x: 240, y: 120 },
      { name: "Snows Basilica", x: 195, y: 140 },
      { name: "Thermal Power", x: 150, y: 60 },
      { name: "Our Town Park", x: 100, y: 110 }
    ]
  },
  Thanjavur: {
    lat: 10.7870,
    lng: 79.1378,
    landmarks: [
      { name: "Brihadeeshwara Temple", x: 130, y: 120 },
      { name: "Palace Complex", x: 170, y: 90 },
      { name: "New Bus Stand", x: 60, y: 110 },
      { name: "Sastri Campus", x: 220, y: 60 }
    ]
  },
  Dindigul: {
    lat: 10.3673,
    lng: 77.9806,
    landmarks: [
      { name: "Rock Fort", x: 150, y: 100 },
      { name: "Begambur", x: 190, y: 130 },
      { name: "GTN College", x: 210, y: 60 },
      { name: "Sirumalai Foot", x: 240, y: 170 }
    ]
  },
  Ranipet: {
    lat: 12.9274,
    lng: 79.3328,
    landmarks: [
      { name: "SIPCOT Area", x: 90, y: 90 },
      { name: "Palar River Bed", x: 150, y: 120 },
      { name: "BHEL Township", x: 220, y: 100 },
      { name: "Tool Room", x: 130, y: 60 }
    ]
  },
  Sivakasi: {
    lat: 9.4532,
    lng: 77.8024,
    landmarks: [
      { name: "Coronation Colony", x: 160, y: 80 },
      { name: "Falls Road", x: 60, y: 140 },
      { name: "SFR College", x: 220, y: 70 },
      { name: "Badrakali Amman", x: 150, y: 110 }
    ]
  },
  Karur: {
    lat: 10.9601,
    lng: 78.0766,
    landmarks: [
      { name: "Pasupatheeswarar", x: 150, y: 110 },
      { name: "Amaravathi Bridge", x: 150, y: 80 },
      { name: "Textile Hub", x: 90, y: 130 },
      { name: "Karur Junction", x: 130, y: 120 }
    ]
  },
  Hosur: {
    lat: 12.7409,
    lng: 77.8253,
    landmarks: [
      { name: "TVS Factory Area", x: 70, y: 150 },
      { name: "Lake Park", x: 150, y: 100 },
      { name: "SIPCOT Phase I", x: 120, y: 70 },
      { name: "Chandoodi Hills", x: 240, y: 50 }
    ]
  },
  Nagercoil: {
    lat: 8.1833,
    lng: 77.4119,
    landmarks: [
      { name: "Nagaraja Temple", x: 150, y: 110 },
      { name: "Vadasery Bus Stand", x: 135, y: 80 },
      { name: "Kottar Market", x: 165, y: 140 },
      { name: "Christian College", x: 90, y: 100 }
    ]
  },
  Kancheepuram: {
    lat: 12.8342,
    lng: 79.7036,
    landmarks: [
      { name: "Ekambareswarar", x: 120, y: 90 },
      { name: "Kamakshi Kovil", x: 160, y: 110 },
      { name: "Varadharaja Temple", x: 220, y: 140 },
      { name: "Weaving Society", x: 90, y: 120 }
    ]
  },
  Tiruvannamalai: {
    lat: 12.2253,
    lng: 79.0747,
    landmarks: [
      { name: "Annamalaiyar Temple", x: 150, y: 100 },
      { name: "Ramana Ashram", x: 120, y: 130 },
      { name: "Girivalam Path", x: 135, y: 60 },
      { name: "Kubera Lingam", x: 210, y: 50 }
    ]
  },
  Kumbakonam: {
    lat: 10.9617,
    lng: 79.3881,
    landmarks: [
      { name: "Mahamaham Tank", x: 150, y: 110 },
      { name: "Kumbeswarar Kovil", x: 135, y: 90 },
      { name: "Sarangapani Temple", x: 165, y: 100 },
      { name: "Kaveri River", x: 150, y: 50 }
    ]
  },
  Ooty: {
    lat: 11.4102,
    lng: 76.6950,
    landmarks: [
      { name: "Botanical Gardens", x: 190, y: 80 },
      { name: "Ooty Lake Resort", x: 90, y: 130 },
      { name: "Doddabetta Peak", x: 240, y: 60 },
      { name: "Charing Cross", x: 150, y: 100 }
    ]
  },
  Neyveli: {
    lat: 11.5333,
    lng: 79.4833,
    landmarks: [
      { name: "Lignite Mine Complex", x: 120, y: 140 },
      { name: "Neyveli Arch", x: 150, y: 50 },
      { name: "Science College", x: 180, y: 100 },
      { name: "Main Bazaar", x: 150, y: 110 }
    ]
  }
};

export default function Register({ onNavigateToLogin, onRegisterSuccess }: RegisterProps) {
  const [tab, setTab] = useState<"donor" | "hospital">("donor");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Password visibility triggers
  const [showPass, setShowPass] = useState(false);
  const [showConf, setShowConf] = useState(false);

  // Donor form state
  const [donorForm, setDonorForm] = useState({
    name: "",
    age: "",
    gender: "Male",
    bloodGroup: BloodGroup.O_POS,
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    city: "Chennai",
    location: "",
    lastDonationDate: "",
    healthStatus: "Healthy",
    availability: true,
    latitude: 13.0827,
    longitude: 80.2707
  });

  // Hospital form state
  const [hospitalForm, setHospitalForm] = useState({
    hospitalName: "",
    address: "",
    city: "Chennai",
    location: "",
    contactPerson: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    latitude: 13.0827,
    longitude: 80.2707
  });

  // Automatically update coordinates when selected city changes
  useEffect(() => {
    const defaultData = CITY_GEODATA[donorForm.city] || CITY_GEODATA.Chennai;
    setDonorForm(prev => ({
      ...prev,
      latitude: defaultData.lat,
      longitude: defaultData.lng
    }));
  }, [donorForm.city]);

  useEffect(() => {
    const defaultData = CITY_GEODATA[hospitalForm.city] || CITY_GEODATA.Chennai;
    setHospitalForm(prev => ({
      ...prev,
      latitude: defaultData.lat,
      longitude: defaultData.lng
    }));
  }, [hospitalForm.city]);

  const handleDonorChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setDonorForm(prev => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const handleHospitalChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setHospitalForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Map coordinate clicks / drags calculation
  const mapRef = useRef<HTMLDivElement>(null);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!mapRef.current) return;
    const rect = mapRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    // Center is (150, 100), range is ±0.015 degrees from city center for high-precision local selection
    const currentCity = tab === "donor" ? donorForm.city : hospitalForm.city;
    const cityCenter = CITY_GEODATA[currentCity] || CITY_GEODATA.Chennai;

    const deltaLng = ((clickX - 150) / 150) * 0.015;
    const deltaLat = -((clickY - 100) / 100) * 0.015; // Invert CSS Y axis

    const finalLat = parseFloat((cityCenter.lat + deltaLat).toFixed(6));
    const finalLng = parseFloat((cityCenter.lng + deltaLng).toFixed(6));

    if (tab === "donor") {
      setDonorForm(prev => ({
        ...prev,
        latitude: finalLat,
        longitude: finalLng
      }));
    } else {
      setHospitalForm(prev => ({
        ...prev,
        latitude: finalLat,
        longitude: finalLng
      }));
    }
  };

  const currentCoords = tab === "donor" 
    ? { lat: donorForm.latitude, lng: donorForm.longitude, city: donorForm.city }
    : { lat: hospitalForm.latitude, lng: hospitalForm.longitude, city: hospitalForm.city };

  // Calculate pin placement coordinates based on state relative to city center
  const getPinPixels = () => {
    const cityCenter = CITY_GEODATA[currentCoords.city] || CITY_GEODATA.Chennai;
    const diffLat = currentCoords.lat - cityCenter.lat;
    const diffLng = currentCoords.lng - cityCenter.lng;

    const pinX = 150 + (diffLng / 0.015) * 150;
    const pinY = 100 - (diffLat / 0.015) * 100;

    // Clamp inside map boundaries
    return {
      x: Math.max(10, Math.min(290, pinX)),
      y: Math.max(10, Math.min(190, pinY))
    };
  };

  const pinPixels = getPinPixels();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Clientside Form Validations
    if (tab === "donor") {
      if (!donorForm.name || !donorForm.age || !donorForm.phone || !donorForm.email || !donorForm.password || !donorForm.confirmPassword || !donorForm.location) {
        setError("Please fill in all required fields.");
        setLoading(false);
        return;
      }
      if (donorForm.password.length < 8) {
        setError("Password must be at least 8 characters long.");
        setLoading(false);
        return;
      }
      if (donorForm.password !== donorForm.confirmPassword) {
        setError("Passwords do not match. Please verify.");
        setLoading(false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(donorForm.email)) {
        setError("Please enter a valid email address.");
        setLoading(false);
        return;
      }
      if (parseInt(donorForm.age) < 18 || parseInt(donorForm.age) > 65) {
        setError("Donor must be between 18 and 65 years old to be eligible.");
        setLoading(false);
        return;
      }
    } else {
      if (!hospitalForm.hospitalName || !hospitalForm.address || !hospitalForm.location || !hospitalForm.contactPerson || !hospitalForm.email || !hospitalForm.phone || !hospitalForm.password || !hospitalForm.confirmPassword) {
        setError("Please fill in all required fields.");
        setLoading(false);
        return;
      }
      if (hospitalForm.password.length < 8) {
        setError("Password must be at least 8 characters long.");
        setLoading(false);
        return;
      }
      if (hospitalForm.password !== hospitalForm.confirmPassword) {
        setError("Passwords do not match. Please verify.");
        setLoading(false);
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(hospitalForm.email)) {
        setError("Please enter a valid official hospital email address.");
        setLoading(false);
        return;
      }
    }

    const url = tab === "donor" ? "/api/auth/register-donor" : "/api/auth/register-hospital";
    const body = tab === "donor" ? donorForm : hospitalForm;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      const data = await response.json();
      if (response.ok && data.success) {
        setSuccess(true);
        setTimeout(() => {
          onRegisterSuccess(data.user);
        }, 1500);
      } else {
        setError(data.message || "Registration failed. Email might already be taken.");
      }
    } catch (err) {
      setError("Server communication error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const currentCityLandmarks = CITY_GEODATA[currentCoords.city]?.landmarks || [];

  return (
    <div id="register-container" className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-zinc-950 transition-colors duration-300">
      {/* Background Decorative Blobs */}
      <div className="absolute top-10 left-10 w-64 h-64 bg-red-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-64 h-64 bg-rose-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-4xl relative z-10 my-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <button
            id="register-back-btn"
            onClick={onNavigateToLogin}
            className="flex items-center gap-2 text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-all text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Login
          </button>
          <div className="flex items-center gap-2">
            <HeartPulse className="w-6 h-6 text-red-600" />
            <span className="font-display font-bold text-slate-950 dark:text-white text-lg">AI Blood Connect</span>
          </div>
        </div>

        {/* Success Modal Block */}
        {success ? (
          <div className="glass-panel rounded-3xl p-12 text-center shadow-2xl animate-fade-in">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 dark:bg-green-950/50 text-green-600 dark:text-green-400 rounded-full mb-6">
              <CheckCircle2 className="w-12 h-12" />
            </div>
            <h2 className="text-2xl font-display font-bold text-slate-950 dark:text-white mb-2">Registration Completed!</h2>
            <p className="text-slate-500 dark:text-zinc-400 text-sm">
              Account created successfully. Synchronizing system databases and establishing secure workspace...
            </p>
          </div>
        ) : (
          <div className="glass-panel rounded-3xl shadow-2xl overflow-hidden bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border border-slate-200/50 dark:border-zinc-800/50">
            {/* Title */}
            <div className="p-6 border-b border-slate-200/50 dark:border-zinc-800/50 bg-white/50 dark:bg-zinc-900/50">
              <h2 className="text-2xl font-display font-bold text-slate-950 dark:text-white">Create New Workspace Account</h2>
              <p className="text-sm text-slate-500 dark:text-zinc-400 mt-1">Join the smart AI-coordinated emergency blood matching network.</p>
            </div>

            {/* Tab selector */}
            <div className="flex p-3 bg-slate-100/50 dark:bg-zinc-900/50 border-b border-slate-200/50 dark:border-zinc-800/50">
              <button
                id="tab-donor"
                type="button"
                onClick={() => setTab("donor")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold transition-all ${
                  tab === "donor"
                    ? "bg-red-600 text-white shadow-lg shadow-red-500/15"
                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <User className="w-4 h-4" />
                Register as Blood Donor
              </button>
              <button
                id="tab-hospital"
                type="button"
                onClick={() => setTab("hospital")}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-semibold transition-all ${
                  tab === "hospital"
                    ? "bg-red-600 text-white shadow-lg shadow-red-500/15"
                    : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <Building className="w-4 h-4" />
                Register as Hospital
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              {error && (
                <div className="bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 p-4 rounded-2xl text-sm font-medium animate-shake">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Inputs Columns */}
                <div className="lg:col-span-2 space-y-4">
                  {tab === "donor" ? (
                    /* DONOR REGISTRATION FORM FIELDS */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Full Name *</label>
                        <input
                          id="donor-name"
                          type="text"
                          name="name"
                          required
                          placeholder="e.g. John Doe"
                          value={donorForm.name}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Email Address *</label>
                        <input
                          id="donor-email"
                          type="email"
                          name="email"
                          required
                          placeholder="e.g. john@example.com"
                          value={donorForm.email}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1 relative">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Password * (Min 8 chars)</label>
                        <div className="relative">
                          <input
                            id="donor-password"
                            type={showPass ? "text" : "password"}
                            name="password"
                            required
                            placeholder="••••••••"
                            value={donorForm.password}
                            onChange={handleDonorChange}
                            className="w-full pl-4 pr-10 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass(!showPass)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                          >
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 relative">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Confirm Password *</label>
                        <div className="relative">
                          <input
                            id="donor-confirm-password"
                            type={showConf ? "text" : "password"}
                            name="confirmPassword"
                            required
                            placeholder="••••••••"
                            value={donorForm.confirmPassword}
                            onChange={handleDonorChange}
                            className="w-full pl-4 pr-10 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConf(!showConf)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                          >
                            {showConf ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Phone Number *</label>
                        <input
                          id="donor-phone"
                          type="tel"
                          name="phone"
                          required
                          placeholder="e.g. +91 98765 43210"
                          value={donorForm.phone}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Blood Group *</label>
                        <select
                          id="donor-bloodgroup"
                          name="bloodGroup"
                          value={donorForm.bloodGroup}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 focus:ring-2 focus:ring-red-500/25 outline-none"
                        >
                          {Object.values(BloodGroup).map((bg) => (
                            <option key={bg} value={bg}>{bg}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Age * (18 - 65)</label>
                        <input
                          id="donor-age"
                          type="number"
                          name="age"
                          required
                          min="18"
                          max="65"
                          placeholder="e.g. 28"
                          value={donorForm.age}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Gender *</label>
                        <select
                          id="donor-gender"
                          name="gender"
                          value={donorForm.gender}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Non-Binary">Non-Binary</option>
                          <option value="Prefer Not To Say">Prefer Not To Say</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">City *</label>
                        <select
                          id="donor-city"
                          name="city"
                          required
                          value={donorForm.city}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none font-medium"
                        >
                          {CITIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Neighborhood / Location Area *</label>
                        <input
                          id="donor-location"
                          type="text"
                          name="location"
                          required
                          placeholder="e.g. Adyar, Gandhipuram"
                          value={donorForm.location}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Last Donation Date</label>
                        <input
                          id="donor-lastdonation"
                          type="date"
                          name="lastDonationDate"
                          value={donorForm.lastDonationDate}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Health Status</label>
                        <select
                          id="donor-healthstatus"
                          name="healthStatus"
                          value={donorForm.healthStatus}
                          onChange={handleDonorChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        >
                          <option value="Healthy">Healthy (No major medication/illness)</option>
                          <option value="Underweight">Underweight (&lt; 50kg)</option>
                          <option value="On Medication">On Medication (Blood thinners/Antibiotics)</option>
                          <option value="Recovering from Cold">Recovering from Cold/Flu</option>
                        </select>
                      </div>

                      <div className="md:col-span-2 flex items-center gap-3 p-3.5 bg-red-500/5 dark:bg-red-500/10 border border-red-500/10 dark:border-red-500/20 rounded-2xl mt-2">
                        <input
                          id="donor-availability"
                          type="checkbox"
                          name="availability"
                          checked={donorForm.availability}
                          onChange={(e) => setDonorForm(prev => ({ ...prev, availability: e.target.checked }))}
                          className="w-5 h-5 accent-red-600 rounded cursor-pointer"
                        />
                        <div className="text-xs">
                          <label htmlFor="donor-availability" className="font-bold text-slate-950 dark:text-white cursor-pointer">
                            I am currently available for emergency requests
                          </label>
                          <p className="text-slate-500 dark:text-zinc-400 mt-0.5">Toggle this in your profile anytime to take yourself offline.</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* HOSPITAL REGISTRATION FORM FIELDS */
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2 space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Hospital Name *</label>
                        <input
                          id="hosp-name"
                          type="text"
                          name="hospitalName"
                          required
                          placeholder="e.g. Apollo Speciality Hospital"
                          value={hospitalForm.hospitalName}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="md:col-span-2 space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Street Address *</label>
                        <input
                          id="hosp-address"
                          type="text"
                          name="address"
                          required
                          placeholder="e.g. 15, Greams Road"
                          value={hospitalForm.address}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1 relative">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Password * (Min 8 chars)</label>
                        <div className="relative">
                          <input
                            id="hosp-password"
                            type={showPass ? "text" : "password"}
                            name="password"
                            required
                            placeholder="••••••••"
                            value={hospitalForm.password}
                            onChange={handleHospitalChange}
                            className="w-full pl-4 pr-10 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPass(!showPass)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                          >
                            {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 relative">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Confirm Password *</label>
                        <div className="relative">
                          <input
                            id="hosp-confirm-password"
                            type={showConf ? "text" : "password"}
                            name="confirmPassword"
                            required
                            placeholder="••••••••"
                            value={hospitalForm.confirmPassword}
                            onChange={handleHospitalChange}
                            className="w-full pl-4 pr-10 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConf(!showConf)}
                            className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                          >
                            {showConf ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Chief Medical Contact Person *</label>
                        <input
                          id="hosp-contact"
                          type="text"
                          name="contactPerson"
                          required
                          placeholder="e.g. Dr. Robert Chen"
                          value={hospitalForm.contactPerson}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Official Email *</label>
                        <input
                          id="hosp-email"
                          type="email"
                          name="email"
                          required
                          placeholder="e.g. emergency@apollo.com"
                          value={hospitalForm.email}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Office Phone Number *</label>
                        <input
                          id="hosp-phone"
                          type="tel"
                          name="phone"
                          required
                          placeholder="e.g. +91 44 2829 0200"
                          value={hospitalForm.phone}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">City *</label>
                        <select
                          id="hosp-city"
                          name="city"
                          required
                          value={hospitalForm.city}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none font-medium"
                        >
                          {CITIES.map((c) => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2 space-y-1">
                        <label className="text-xs font-semibold text-slate-600 dark:text-zinc-400">Neighborhood / Location Area *</label>
                        <input
                          id="hosp-location"
                          type="text"
                          name="location"
                          required
                          placeholder="e.g. Greams Road, Nungambakkam"
                          value={hospitalForm.location}
                          onChange={handleHospitalChange}
                          className="w-full px-4 py-2.5 bg-white/50 dark:bg-zinc-900/50 border border-slate-200 dark:border-zinc-800 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-red-500/25 outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Geolocation Map Column */}
                <div className="space-y-4">
                  <div className="glass-panel p-4 rounded-2xl border border-slate-200/60 dark:border-zinc-800/60 bg-slate-50/50 dark:bg-zinc-950/20">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-zinc-300">
                        <Locate className="w-4 h-4 text-red-500 animate-pulse" />
                        <span>INTERACTIVE GPS POSITIONING</span>
                      </div>
                      <span className="text-[10px] bg-red-100 dark:bg-red-950/50 text-red-600 dark:text-red-400 px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">
                        Live Grid
                      </span>
                    </div>

                    {/* Coordinates output box */}
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      <div className="bg-white/80 dark:bg-zinc-900/80 p-2 rounded-xl border border-slate-150 dark:border-zinc-800 text-center">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Latitude</span>
                        <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">{currentCoords.lat}</span>
                      </div>
                      <div className="bg-white/80 dark:bg-zinc-900/80 p-2 rounded-xl border border-slate-150 dark:border-zinc-800 text-center">
                        <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Longitude</span>
                        <span className="text-xs font-mono font-bold text-slate-900 dark:text-white">{currentCoords.lng}</span>
                      </div>
                    </div>

                    {/* Highly interactive abstract vector grid map */}
                    <div 
                      id="interactive-radar-map"
                      ref={mapRef}
                      onClick={handleMapClick}
                      className="relative w-full h-48 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-950 cursor-crosshair overflow-hidden group shadow-inner transition-all hover:border-red-400/50"
                      title="Click anywhere on the map to manually adjust coordinates"
                    >
                      {/* Grid overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:15px_15px]"></div>
                      
                      {/* Sonar Radar concentric circles */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-36 h-36 rounded-full border border-red-500/5 dark:border-red-500/10 animate-pulse"></div>
                        <div className="w-20 h-20 rounded-full border border-red-500/5 dark:border-red-500/10"></div>
                      </div>

                      {/* City Center Marker Label */}
                      <div className="absolute top-2 left-2 bg-slate-900/85 text-white text-[9px] px-2 py-0.5 rounded-md font-sans tracking-wide pointer-events-none">
                        📍 Center: <span className="font-bold">{currentCoords.city}</span>
                      </div>

                      {/* Mock localized landmark dots */}
                      {currentCityLandmarks.map((landmark) => (
                        <div
                          key={landmark.name}
                          style={{ left: `${landmark.x}px`, top: `${landmark.y}px` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
                        >
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-400/40 dark:bg-zinc-600/60"></div>
                          <span className="text-[8px] text-slate-400/80 dark:text-zinc-500 whitespace-nowrap mt-0.5 scale-90">
                            {landmark.name}
                          </span>
                        </div>
                      ))}

                      {/* Pulse concentric rings on selected pin location */}
                      <div
                        style={{ left: `${pinPixels.x}px`, top: `${pinPixels.y}px` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 pointer-events-none flex items-center justify-center"
                      >
                        <div className="absolute w-full h-full rounded-full bg-red-600/20 dark:bg-red-500/20 animate-ping"></div>
                        <div className="w-3 h-3 rounded-full bg-red-600 dark:bg-red-500 border border-white dark:border-zinc-950 shadow-md"></div>
                      </div>

                      {/* Map coordinate adjustment hint */}
                      <div className="absolute bottom-2 inset-x-2 text-center text-[9px] text-slate-400 dark:text-zinc-500 font-medium bg-slate-50/90 dark:bg-zinc-900/90 py-1 rounded-lg border border-slate-200/50 dark:border-zinc-800/50 pointer-events-none transition-opacity group-hover:opacity-100">
                        🎯 Click to relocate or refine coordinates manually
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400 mt-2 text-center leading-normal">
                      The AI Master Agent calculates dispatch times and priority queues using this precise coordinate.
                    </div>
                  </div>
                </div>
              </div>

              {/* Submit */}
              <button
                id="register-submit-btn"
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-2xl font-semibold shadow-lg shadow-red-500/15 active:scale-98 transition-all disabled:opacity-50 select-none cursor-pointer text-sm"
              >
                {loading ? "Registering and syncing database..." : "Create Account & Connect to Grid"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
