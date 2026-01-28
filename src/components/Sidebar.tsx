import type { Chat, Model } from '../types';

interface SidebarProps {
  selectedModel: Model;
  selectedVariant: string | null;
  onModelChange: (model: Model) => void;
  onVariantChange: (variantId: string) => void;
  chats: Chat[];
  currentChatId: string | null;
  onChatSelect: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat: (chatId: string) => void;
  onClearHistory: () => void;
  currentUser: string | null;
  onLogout: () => void;
  models: Model[];
}

export function Sidebar({
  selectedModel,
  selectedVariant,
  onModelChange,
  onVariantChange,
  chats,
  currentChatId,
  onChatSelect,
  onNewChat,
  onDeleteChat,
  onClearHistory,
  currentUser,
  onLogout,
  models,
}: SidebarProps) {
  const hasVariants = selectedModel.variants && selectedModel.variants.length > 0;

  return (
    <div className="w-72 bg-slate-900 text-white flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 border-b border-slate-700">
        <h1 className="text-xl font-bold">Kong AI Chat</h1>
      </div>

      {/* Model Selection */}
      <div className="p-4 border-b border-slate-700 space-y-3">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Provider</label>
          <select
            value={selectedModel.id}
            onChange={(e) => {
              const model = models.find((m) => m.id === e.target.value);
              if (model) onModelChange(model);
            }}
            className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.provider})
              </option>
            ))}
          </select>
        </div>

        {hasVariants && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">Model</label>
            <select
              value={selectedVariant || ''}
              onChange={(e) => onVariantChange(e.target.value)}
              className="w-full bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
            >
              {selectedModel.variants!.map((variant) => (
                <option key={variant.id} value={variant.id}>
                  {variant.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Chat History */}
      <div className="flex-1 overflow-y-auto p-2">
        <div className="flex items-center justify-between px-2 py-1">
          <span className="text-xs text-slate-400 uppercase">Chat History</span>
          {chats.length > 0 && (
            <button
              onClick={onClearHistory}
              className="text-xs text-slate-500 hover:text-red-400 transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
        {chats.length === 0 ? (
          <div className="text-slate-500 text-sm px-2 py-4 text-center">
            No chats yet
          </div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              className={`group flex items-center rounded-lg mb-1 transition-colors ${
                currentChatId === chat.id
                  ? 'bg-slate-700'
                  : 'hover:bg-slate-800'
              }`}
            >
              <button
                onClick={() => onChatSelect(chat.id)}
                className={`flex-1 text-left px-3 py-2 truncate text-sm ${
                  currentChatId === chat.id ? 'text-white' : 'text-slate-300'
                }`}
              >
                {chat.title}
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="px-2 py-2 text-slate-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
                title="Delete chat"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
              </button>
            </div>
          ))
        )}
      </div>

      {/* New Chat Button */}
      <div className="p-4 border-t border-slate-700 space-y-3">
        <button
          onClick={onNewChat}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 px-4 rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
        >
          <span>+</span> New Chat
        </button>

        {/* User Info & Logout */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-slate-400 truncate">{currentUser}</span>
          <button
            onClick={onLogout}
            className="text-slate-400 hover:text-white transition-colors"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
