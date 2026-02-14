"use client";

import { useState } from "react";

interface UploadResult {
  success: boolean;
  articleCount: number;
  lawName: string;
  articles: { article_number: string; article_title: string | null }[];
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [lawName, setLawName] = useState("");
  const [enforcementDate, setEnforcementDate] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !lawName.trim()) return;

    setIsUploading(true);
    setResult(null);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("lawName", lawName.trim());
      if (enforcementDate) {
        formData.append("enforcementDate", enforcementDate);
      }

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setResult(data);
      setFile(null);
      setLawName("");
      setEnforcementDate("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "업로드 실패");
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950">
      <header className="border-b border-gray-200 dark:border-gray-800 px-6 py-3">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            법률 PDF 업로드
          </h1>
          <a
            href="/chat"
            className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            채팅으로 돌아가기
          </a>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-6 py-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* File input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              PDF 파일
            </label>
            <input
              type="file"
              accept=".pdf"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 dark:file:bg-blue-900 dark:file:text-blue-300"
            />
          </div>

          {/* Law name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              법률명
            </label>
            <input
              type="text"
              value={lawName}
              onChange={(e) => setLawName(e.target.value)}
              placeholder="예: 민법, 근로기준법"
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Enforcement date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              시행일 (선택)
            </label>
            <input
              type="date"
              value={enforcementDate}
              onChange={(e) => setEnforcementDate(e.target.value)}
              className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={isUploading || !file || !lawName.trim()}
            className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isUploading ? "처리 중..." : "업로드 및 인덱싱"}
          </button>
        </form>

        {/* Error */}
        {error && (
          <div className="mt-6 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 p-4">
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        )}

        {/* Success */}
        {result && (
          <div className="mt-6 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-4">
            <p className="text-sm font-medium text-green-700 dark:text-green-300 mb-2">
              {result.lawName}: {result.articleCount}개 조항 인덱싱 완료
            </p>
            <ul className="text-xs text-green-600 dark:text-green-400 space-y-0.5 max-h-40 overflow-y-auto">
              {result.articles.map((a, i) => (
                <li key={i}>
                  {a.article_number}
                  {a.article_title ? ` (${a.article_title})` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>
    </div>
  );
}
