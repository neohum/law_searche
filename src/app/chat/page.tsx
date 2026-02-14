import { ChatWindow } from "@/components/chat-window";

export default function ChatPage() {
  return (
    <div className="flex h-screen flex-col bg-white dark:bg-gray-950">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-gray-200 dark:border-gray-800 px-6 py-3">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            법률 검색 AI
          </h1>
          <span className="rounded-md bg-blue-100 dark:bg-blue-900 px-2 py-0.5 text-xs font-medium text-blue-700 dark:text-blue-300">
            MVP
          </span>
        </div>
        <a
          href="/upload"
          className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          법률 PDF 업로드
        </a>
      </header>

      {/* Chat area */}
      <main className="flex-1 overflow-hidden">
        <div className="mx-auto h-full max-w-3xl">
          <ChatWindow />
        </div>
      </main>
    </div>
  );
}
