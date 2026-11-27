import { useState } from "react";
import { complaintService } from "../services/complaints";
import VoiceInput from "./VoiceInput";

const CATEGORIES = [
  "Road & Infrastructure",
  "Water Supply",
  "Electricity",
  "Sanitation & Waste",
  "Public Transport",
  "Healthcare",
  "Education",
  "Environment",
  "Other",
];

export default function ComplaintForm({ onSuccess }) {
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [voiceAudio, setVoiceAudio] = useState(null);   // 👈 NEW
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handlePhotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("category", category);
      formData.append("description", description);
      if (location) formData.append("location", location);
      if (photo) formData.append("photo", photo);
      if (voiceAudio) {
        formData.append("voice_note", voiceAudio, "voice_note.webm");   // 👈 NEW
      }

      await complaintService.createComplaint(formData);

      setSuccess("✅ Complaint submitted successfully!");
      setCategory(CATEGORIES[0]);
      setDescription("");
      setLocation("");
      setPhoto(null);
      setPreview(null);
      setVoiceAudio(null);   // 👈 NEW
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err.response?.data?.detail || "Failed to submit complaint");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>📝 Report New Issue</h2>

      <form onSubmit={handleSubmit} className="form">
        <label>Category</label>
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>

        {/* Description with voice input */}
        <div className="label-row">
          <label>Description</label>
          <VoiceInput
            onResult={(text) =>
              setDescription((prev) => (prev ? `${prev} ${text}` : text))
            }
            onAudio={(blob) => setVoiceAudio(blob)}   // 👈 NEW
            label="Speak description"
          />
        </div>
        <textarea
          rows="4"
          placeholder="Describe the issue in detail... or click 🎤 to speak"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />

        {/* Location with voice input */}
        <div className="label-row">
          <label>Location</label>
          <VoiceInput
            onResult={(text) =>
              setLocation((prev) => (prev ? `${prev} ${text}` : text))
            }
            label="Speak location"
          />
        </div>
        <input
          type="text"
          placeholder="e.g., MG Road, Bangalore — or click 🎤 to speak"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <label>Photo (optional)</label>
        <input type="file" accept="image/*" onChange={handlePhotoChange} />

        {preview && (
          <img
            src={preview}
            alt="Preview"
            style={{ maxWidth: "200px", borderRadius: 8, marginTop: 8 }}
          />
        )}

        {voiceAudio && (
          <p className="file-info">🎤 Voice note recorded ({(voiceAudio.size / 1024).toFixed(1)} KB)</p>
        )}

        {error && <p className="error">{error}</p>}
        {success && <p className="success">{success}</p>}

        <button type="submit" className="btn" disabled={loading}>
          {loading ? "Submitting..." : "Submit Complaint"}
        </button>
      </form>
    </div>
  );
}