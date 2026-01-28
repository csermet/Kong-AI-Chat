import { useState, useCallback, useEffect } from 'react';
import { Sidebar, ChatArea, MessageInput, Login } from './components';
import { validateUser, saveSession, isSessionValid, clearSession, getSession } from './utils/auth';
import type { Chat, Message, Model, RuntimeConfig } from './types';

const STORAGE_KEY = 'kong-ai-chat-history';

function loadChatsFromStorage(): Chat[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.map((chat: Chat) => ({
        ...chat,
        createdAt: new Date(chat.createdAt),
        messages: chat.messages.map((msg: Message) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        })),
      }));
    }
  } catch (e) {
    console.error('Failed to load chats from storage:', e);
  }
  return [];
}

function getDefaultVariant(model: Model): string | null {
  if (!model.variants || model.variants.length === 0) return null;
  return model.defaultVariant || model.variants[0].id;
}

function App() {
  const [runtimeConfig, setRuntimeConfig] = useState<RuntimeConfig | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);

  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null);
  const [chats, setChats] = useState<Chat[]>(loadChatsFromStorage);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load runtime config
  useEffect(() => {
    fetch('/config.json')
      .then((res) => res.json())
      .then((config: RuntimeConfig) => {
        setRuntimeConfig(config);
        const firstModel = config.models[0];
        setSelectedModel(firstModel);
        setSelectedVariant(getDefaultVariant(firstModel));
      })
      .catch((err) => {
        console.error('Failed to load config:', err);
        setConfigError('Failed to load configuration');
      });
  }, []);

  // Check existing session
  useEffect(() => {
    if (runtimeConfig && isSessionValid()) {
      const session = getSession();
      if (session) {
        setIsAuthenticated(true);
        setCurrentUser(session.username);
      }
    }
  }, [runtimeConfig]);

  // Save chats to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
  }, [chats]);

  const handleModelChange = useCallback((model: Model) => {
    setSelectedModel(model);
    setSelectedVariant(getDefaultVariant(model));
  }, []);

  const handleLogin = useCallback(
    (username: string, password: string): boolean => {
      if (!runtimeConfig) return false;

      const isValid = validateUser(username, password, runtimeConfig);
      if (isValid) {
        saveSession(username);
        setIsAuthenticated(true);
        setCurrentUser(username);
        return true;
      }
      return false;
    },
    [runtimeConfig]
  );

  const handleLogout = useCallback(() => {
    clearSession();
    setIsAuthenticated(false);
    setCurrentUser(null);
  }, []);

  const deleteChat = useCallback((chatId: string) => {
    setChats((prev) => prev.filter((chat) => chat.id !== chatId));
    if (currentChatId === chatId) {
      setCurrentChatId(null);
    }
  }, [currentChatId]);

  const clearHistory = useCallback(() => {
    if (confirm('Are you sure you want to delete all chats?')) {
      setChats([]);
      setCurrentChatId(null);
    }
  }, []);

  const currentChat = chats.find((c) => c.id === currentChatId);
  const messages = currentChat?.messages || [];

  const createNewChat = useCallback(() => {
    if (!selectedModel) return;
    const newChat: Chat = {
      id: crypto.randomUUID(),
      title: 'New Chat',
      messages: [],
      modelId: selectedModel.id,
      createdAt: new Date(),
    };
    setChats((prev) => [newChat, ...prev]);
    setCurrentChatId(newChat.id);
  }, [selectedModel]);

  const sendMessage = useCallback(
    async (content: string) => {
      if (!runtimeConfig || !selectedModel) return;

      // Create chat if none exists
      let chatId = currentChatId;
      if (!chatId) {
        const newChat: Chat = {
          id: crypto.randomUUID(),
          title: content.slice(0, 30) + (content.length > 30 ? '...' : ''),
          messages: [],
          modelId: selectedModel.id,
          createdAt: new Date(),
        };
        setChats((prev) => [newChat, ...prev]);
        chatId = newChat.id;
        setCurrentChatId(chatId);
      }

      // Add user message
      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content,
        timestamp: new Date(),
      };

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId
            ? {
                ...chat,
                messages: [...chat.messages, userMessage],
                title:
                  chat.messages.length === 0
                    ? content.slice(0, 30) + (content.length > 30 ? '...' : '')
                    : chat.title,
              }
            : chat
        )
      );

      setIsLoading(true);
      const startTime = Date.now();

      try {
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };

        // Claude API requires this header for browser requests
        if (selectedModel.id === 'claude') {
          headers['anthropic-dangerous-direct-browser-access'] = 'true';
        }

        const requestBody: Record<string, unknown> = {
          messages: [{ role: 'user', content }],
        };

        // Build dynamic endpoint: base endpoint + variant id (e.g., /aigpt-gpt-4o)
        const endpoint = selectedVariant
          ? `${selectedModel.endpoint}-${selectedVariant}`
          : selectedModel.endpoint;

        const response = await fetch(`${runtimeConfig.baseUrl}${endpoint}`, {
          method: 'POST',
          headers,
          body: JSON.stringify(requestBody),
        });

        const responseTime = Date.now() - startTime;
        const data = await response.json();

        const assistantContent =
          data.choices?.[0]?.message?.content ||
          data.error?.message ||
          'No response received';

        // Get variant name for display
        const variantName = selectedVariant
          ? selectedModel.variants?.find((v) => v.id === selectedVariant)?.name
          : null;

        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: assistantContent,
          timestamp: new Date(),
          metadata: {
            model: selectedModel.name,
            variant: variantName || undefined,
            responseTime,
          },
        };

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === chatId
              ? { ...chat, messages: [...chat.messages, assistantMessage] }
              : chat
          )
        );
      } catch (error) {
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: `Error: ${error instanceof Error ? error.message : 'Failed to fetch response'}`,
          timestamp: new Date(),
          metadata: {
            model: selectedModel.name,
            responseTime: Date.now() - startTime,
          },
        };

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === chatId
              ? { ...chat, messages: [...chat.messages, assistantMessage] }
              : chat
          )
        );
      } finally {
        setIsLoading(false);
      }
    },
    [currentChatId, selectedModel, selectedVariant, runtimeConfig]
  );

  // Loading state
  if (!runtimeConfig || !selectedModel) {
    if (configError) {
      return (
        <div className="min-h-screen bg-slate-800 flex items-center justify-center">
          <div className="text-red-400">{configError}</div>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-slate-800 flex items-center justify-center">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  // Login screen
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  // Get current variant name for header display
  const currentVariantName = selectedVariant
    ? selectedModel.variants?.find((v) => v.id === selectedVariant)?.name
    : null;

  // Build dynamic endpoint for display
  const displayEndpoint = selectedVariant
    ? `${selectedModel.endpoint}-${selectedVariant}`
    : selectedModel.endpoint;

  return (
    <div className="flex h-screen bg-slate-800">
      <Sidebar
        selectedModel={selectedModel}
        selectedVariant={selectedVariant}
        onModelChange={handleModelChange}
        onVariantChange={setSelectedVariant}
        chats={chats}
        currentChatId={currentChatId}
        onChatSelect={setCurrentChatId}
        onNewChat={createNewChat}
        onDeleteChat={deleteChat}
        onClearHistory={clearHistory}
        currentUser={currentUser}
        onLogout={handleLogout}
        models={runtimeConfig.models}
      />
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-slate-800 border-b border-slate-700 px-6 py-3">
          <div className="flex items-center justify-between">
            <div className="text-slate-300">
              <span className="text-slate-500">Model:</span>{' '}
              <span className="font-medium text-white">
                {currentVariantName || selectedModel.name}
              </span>
              <span className="text-slate-500 ml-2">({selectedModel.provider})</span>
            </div>
            <div className="text-sm text-slate-400">
              Endpoint: <code className="text-blue-400">{displayEndpoint}</code>
            </div>
          </div>
          {selectedModel.description && (
            <div className="text-xs text-slate-500 mt-1">
              {selectedModel.description}
            </div>
          )}
        </div>

        {/* Chat Area */}
        <ChatArea messages={messages} isLoading={isLoading} />

        {/* Input */}
        <MessageInput onSend={sendMessage} disabled={isLoading} />
      </div>
    </div>
  );
}

export default App;
