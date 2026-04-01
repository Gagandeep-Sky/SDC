"use client";

import { useState } from "react";
import axios from "axios";
import { Send, AlertTriangle, CheckCircle, Globe, Camera, MapPin, Navigation, X } from "lucide-react";

export default function Home() {
  const [text, setText] = useState("");
  const [location, setLocation] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  // --- NEW: State to hold the actual file to send to backend ---
  const [imageFile, setImageFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [result, setResult] = useState<any>(null);

  // --- 📸 IMAGE UPLOAD LOGIC ---
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file); // Save the actual file data
      setImagePreview(URL.createObjectURL(file)); // Show the visual preview
    }
  };

  const removeImage = () => {
    setImagePreview(null);
    setImageFile(null); // Clear the file data
  };

  // --- 📍 GEOLOCATION LOGIC ---
  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        // Grab the precise GPS coordinates
        setLocation(`${position.coords.latitude.toFixed(5)}, ${position.coords.longitude.toFixed(5)}`);
        setIsLocating(false);
      },
      (error) => {
        alert("Unable to retrieve your location. Please type it manually.");
        setIsLocating(false);
      }
    );
  };

  // --- 🚀 UPDATED SUBMIT LOGIC (FormData) ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);

    // Create a FormData object (this is how browsers send files securely)
    const formData = new FormData();
    formData.append("text", text);
    if (location) formData.append("location", location);
    if (imageFile) formData.append("image", imageFile); // Attach the file!

    try {
      // Notice we send formData, and set the Content-Type header
      const response = await axios.post("http://127.0.0.1:8000/api/v1/complaints/submit", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      setResult(response.data);
    } catch (error) {
      alert("Backend connection offline. Is your Python server running?");
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 md:p-8 font-sans text-slate-900">
      <div className="w-full max-w-3xl">
        
        {/* Brand Header */}
        <div className="flex items-center justify-center gap-3 mb-8 text-indigo-600">
          <Globe size={32} strokeWidth={2.5} />
          <h1 className="text-2xl font-black tracking-tighter uppercase">Smart City SPGS</h1>
        </div>

        <div className="bg-white rounded-3xl shadow-xl border border-slate-200 p-8 md:p-12 transition-all">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">Report an Issue</h2>
            <p className="text-slate-500 font-medium">Add photos and location data for faster resolution.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* 📍 Location Input Section */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block ml-1 flex items-center gap-2">
                <MapPin size={14} /> Incident Location
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 outline-none transition-all"
                  placeholder="e.g., 123 Main St or use GPS..."
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
                <button
                  type="button"
                  onClick={handleGetLocation}
                  disabled={isLocating}
                  className="bg-indigo-50 text-indigo-600 border border-indigo-100 hover:bg-indigo-100 font-bold px-6 rounded-2xl flex items-center justify-center transition-all min-w-[120px]"
                >
                  {isLocating ? "Locating..." : <><Navigation size={18} className="mr-2" /> GPS</>}
                </button>
              </div>
            </div>

            {/* 📸 Image Upload Section */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block ml-1 flex items-center gap-2">
                <Camera size={14} /> Photographic Evidence
              </label>
              
              {!imagePreview ? (
                <div className="relative border-2 border-dashed border-slate-300 rounded-3xl p-10 hover:bg-slate-50 hover:border-indigo-400 transition-all text-center group cursor-pointer">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={handleImageChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <div className="flex flex-col items-center justify-center text-slate-400 group-hover:text-indigo-500">
                    <Camera size={40} className="mb-3" />
                    <p className="font-bold text-sm">Click or drag image to upload</p>
                    <p className="text-xs mt-1">JPEG, PNG up to 5MB</p>
                  </div>
                </div>
              ) : (
                <div className="relative w-full h-48 rounded-3xl overflow-hidden border border-slate-200 shadow-inner group">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
                  <button 
                    type="button"
                    onClick={removeImage}
                    className="absolute top-3 right-3 bg-red-500 text-white p-2 rounded-full shadow-lg hover:bg-red-600 hover:scale-110 transition-all z-10"
                  >
                    <X size={16} strokeWidth={3} />
                  </button>
                </div>
              )}
            </div>

            {/* 📝 Text Details Section */}
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block ml-1">
                Description
              </label>
              <textarea
                className="w-full bg-slate-50 border border-slate-200 rounded-3xl p-6 text-slate-800 placeholder-slate-400 focus:bg-white focus:border-indigo-500 outline-none transition-all resize-none shadow-inner min-h-[120px]"
                placeholder="Describe the problem in detail..."
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </div>
            
            {/* Submit Button */}
            <button
              disabled={loading || !text.trim()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black text-lg py-5 rounded-2xl shadow-lg shadow-indigo-500/30 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:active:scale-100 active:scale-[0.98]"
            >
              {loading ? "Processing..." : <>Submit Grievance <Send size={20} /></>}
            </button>
          </form>

          {/* Success Results Card */}
          {result && (
            <div className="mt-10 bg-emerald-50 rounded-[2rem] p-8 border border-emerald-100 animate-in fade-in zoom-in duration-500">
              <div className="flex items-center gap-3 mb-6">
                <CheckCircle className="text-emerald-600" size={24} />
                <h3 className="text-xl font-black text-slate-900">Registered Successfully</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DataCard label="Tracking ID" value={result.tracking_id} color="text-indigo-600 font-mono" />
                <DataCard label="Assigned Unit" value={result.assigned_department} />
                <div className="bg-white p-5 rounded-2xl md:col-span-2 flex justify-between items-center shadow-sm">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">AI Urgency Rating</p>
                    <p className="text-2xl font-black text-slate-900">{result.urgency_score} <span className="text-slate-300 text-sm">/ 5</span></p>
                  </div>
                  {result.urgency_score >= 4 && (
                    <span className="bg-red-100 border border-red-200 text-red-700 text-xs font-black px-4 py-2 rounded-full flex items-center gap-2 animate-pulse shadow-sm">
                      <AlertTriangle size={16} /> HIGH PRIORITY
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function DataCard({ label, value, color = "text-slate-900" }: any) {
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className={`font-bold ${color}`}>{value}</p>
    </div>
  );
}