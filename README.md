# Kong AI Chat

Kong AI Gateway demo uygulaması. ChatGPT benzeri bir arayüz ile Kong Gateway üzerinden farklı AI modellerini test edebilirsiniz.

## Özellikler

- Multi-model desteği (GPT, Gemini, Claude vb.)
- Chat geçmişi (localStorage)
- Basit kullanıcı authentication
- Response time ve model metadata gösterimi
- Kubernetes-ready yapı

## Kurulum

### 1. Bağımlılıkları yükle

```bash
npm install
```

### 2. Config dosyasını oluştur

```bash
cp public/config.example.json public/config.json
```

### 3. Config'i düzenle

`public/config.json` dosyasını aç ve şunları değiştir:

```json
{
  "baseUrl": "/api",
  "kongBaseUrl": "https://senin-kong-gateway.com",
  "models": [
    {
      "id": "gpt",
      "name": "GPT-4",
      "endpoint": "/senin-gpt-route",
      "provider": "OpenAI"
    }
  ],
  "auth": {
    "secret": "EN-AZ-32-KARAKTER-GIZLI-ANAHTAR",
    "encryptedUsers": ""
  }
}
```

### 4. Vite proxy'sini güncelle (development için)

`vite.config.ts` dosyasında Kong Gateway URL'ini güncelle:

```typescript
proxy: {
  '/api': {
    target: 'https://senin-kong-gateway.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
  },
},
```

### 5. Kullanıcıları ekle ve şifrele

`scripts/encrypt-users.js` dosyasını aç ve kullanıcıları düzenle:

```javascript
const users = [
  { username: 'demo', password: 'demo123' },
  { username: 'admin', password: 'guclu-sifre' },
];
```

Sonra şifrele:

```bash
npm run encrypt-users
```

### 6. Uygulamayı başlat

```bash
npm run dev
```

Tarayıcıda http://localhost:5173 adresine git.

## Production Build

```bash
npm run build
```

Build çıktısı `dist/` klasöründe olacak.

## Kubernetes Deployment

### ConfigMap örneği

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: kong-ai-chat-config
data:
  config.json: |
    {
      "baseUrl": "https://kong-gateway.prod.com",
      "models": [...],
      "auth": {
        "secret": "production-secret-key",
        "encryptedUsers": "U2FsdGVkX1..."
      }
    }
```

### Deployment örneği

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: kong-ai-chat
spec:
  template:
    spec:
      containers:
        - name: kong-ai-chat
          image: nginx:alpine
          volumeMounts:
            - name: config
              mountPath: /usr/share/nginx/html/config.json
              subPath: config.json
            - name: app
              mountPath: /usr/share/nginx/html
      volumes:
        - name: config
          configMap:
            name: kong-ai-chat-config
        - name: app
          # Build çıktısını içeren volume
```

## Dosya Yapısı

```
├── public/
│   ├── config.json          # Gerçek config (gitignore'da)
│   └── config.example.json  # Örnek config
├── scripts/
│   └── encrypt-users.js     # Kullanıcı şifreleme
├── src/
│   ├── components/
│   │   ├── ChatArea.tsx
│   │   ├── Login.tsx
│   │   ├── MessageInput.tsx
│   │   └── Sidebar.tsx
│   ├── utils/
│   │   └── auth.ts
│   ├── types/
│   │   └── index.ts
│   └── App.tsx
└── vite.config.ts
```

## Komutlar

| Komut | Açıklama |
|-------|----------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run preview` | Build önizleme |
| `npm run encrypt-users` | Kullanıcıları şifrele |
