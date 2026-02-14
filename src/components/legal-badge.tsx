"use client";

import { useState } from "react";
import type { VerificationResult } from "@/types/legal";

const statusConfig = {
  verified: {
    label: "검증됨",
    color: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    dot: "bg-green-500",
  },
  partial: {
    label: "부분 검증",
    color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
    dot: "bg-yellow-500",
  },
  unverified: {
    label: "미검증",
    color: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
    dot: "bg-red-500",
  },
  pending: {
    label: "검증 중...",
    color: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
    dot: "bg-gray-400",
  },
};

export function LegalBadge({ verification }: { verification: VerificationResult }) {
  const [expanded, setExpanded] = useState(false);
  const config = statusConfig[verification.status];

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${config.color} cursor-pointer hover:opacity-80 transition-opacity`}
      >
        <span className={`inline-block h-2 w-2 rounded-full ${config.dot}`} />
        {config.label}
        <svg
          className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {expanded && (
        <div className="mt-2 text-xs space-y-1">
          <p className="text-gray-600 dark:text-gray-400">{verification.details}</p>
          {verification.cited_articles.length > 0 && (
            <div>
              <span className="font-medium">인용 조항: </span>
              {verification.cited_articles
                .map((a) => `${a.law_name} ${a.article_number}`)
                .join(", ")}
            </div>
          )}
          {verification.missing_articles.length > 0 && (
            <div className="text-red-600 dark:text-red-400">
              <span className="font-medium">미확인 조항: </span>
              {verification.missing_articles
                .map((a) => `${a.law_name} ${a.article_number}`)
                .join(", ")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
