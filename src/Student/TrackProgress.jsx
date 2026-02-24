import React, { useState, useEffect } from "react";

export default function TrackProgress({ title, company, initialProgress = 0 }) {
  const [progress, setProgress] = useState(initialProgress);
  const [status, setStatus] = useState(initialProgress === 100 ? "Completed" : "In-progress");

  // Update status automatically when progress changes
  useEffect(() => {
    if (progress === 100) {
      setStatus("Completed");
    } else {
      setStatus("In-progress");
    }
  }, [progress]);

  const handleProgressClick = (value) => {
    setProgress(value);
  };

 return (
  <div className="min-h-screen pt-32 bg-gray-50 flex items-start justify-center">
    <div className="w-full max-w-xl p-6 bg-white shadow-md rounded-lg">
      {/* Project Info */}
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">Project: {title}</h2>
        <p className="text-gray-600">Company: {company}</p>
      </div>

      {/* Progress Buttons */}
      <div className="flex gap-3 mb-4 flex-wrap">
        {[25, 50, 75, 90, 100].map((value) => (
          <button
            key={value}
            onClick={() => setProgress(value)}
            className={`px-4 py-2 rounded-lg font-semibold 
              ${progress >= value ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-700"} 
              hover:bg-blue-500 hover:text-white transition`}
          >
            {value}%
          </button>
        ))}
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-6 mb-3">
        <div
          className="bg-blue-600 h-6 rounded-full transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Status */}
      <p className="text-lg font-medium">
        Status:{" "}
        <span className={status === "Completed" ? "text-green-600" : "text-yellow-600"}>
          {status}
        </span>
      </p>
    </div>
  </div>
);
}