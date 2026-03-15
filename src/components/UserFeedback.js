// src/components/UserFeedback.js
import React, { useState } from "react";
import { ref, push } from "firebase/database";
import { db } from "../firebase";
import { getAuth } from "firebase/auth";

export default function UserFeedback() {
  const [feedback, setFeedback] = useState("");
  const [sending, setSending] = useState(false);
  const auth = getAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = (feedback || "").trim();
    if (!text) {
      alert("⚠️ Please enter feedback before submitting.");
      return;
    }

    try {
      setSending(true);
      const user = auth.currentUser;
      await push(ref(db, "userFeedback"), {
        uid: user?.uid || null,
        email: user?.email || null,
        feedback: text,
        timestamp: Date.now(),
      });
      alert("✅ Feedback submitted. Thank you!");
      setFeedback("");
    } catch (err) {
      console.error("Feedback submit error:", err);
      alert("❌ Failed to submit feedback. Try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-6 p-4 bg-white border rounded shadow-sm">
      <h3 className="text-lg font-semibold mb-2">📝 Send Feedback</h3>
      <form onSubmit={handleSubmit}>
        <textarea
          className="w-full border rounded p-2 mb-3"
          rows={4}
          placeholder="Tell us about your experience, suggestions or issues..."
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={sending}
            className={`px-4 py-2 rounded text-white ${sending ? "bg-gray-400" : "bg-green-600 hover:bg-green-700"}`}
          >
            {sending ? "Sending..." : "Submit Feedback"}
          </button>
          <button
            type="button"
            onClick={() => setFeedback("")}
            className="px-3 py-2 rounded bg-gray-200 hover:bg-gray-300"
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  );
}
