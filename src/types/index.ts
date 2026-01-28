export interface ModelVariant {
  id: string;
  name: string;
}

export interface Model {
  id: string;
  name: string;
  endpoint: string;
  provider: string;
  variants?: ModelVariant[];
  defaultVariant?: string;
  description?: string;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  metadata?: {
    model?: string;
    variant?: string;
    responseTime?: number;
  };
}

export interface Chat {
  id: string;
  title: string;
  messages: Message[];
  modelId: string;
  createdAt: Date;
}

export interface User {
  username: string;
  password: string;
}

export interface RuntimeConfig {
  baseUrl: string;
  models: Model[];
  auth: {
    secret: string;
    encryptedUsers: string;
  };
}
