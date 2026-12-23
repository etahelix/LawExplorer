<h1 align="center">
LawExplorer
</h1>

<p align="center">
Built by <strong>Eta Helix</strong>
</p>

## About
LawExplorer is a personal law assistant web application developed by **Eta Helix**.

## Getting Started

### 1. Environment Setup
Copy `.env.example` to `.env.local` and fill in your Supabase, OpenAI, Twilio, and JWT credentials:
```bash
cp .env.example .env.local
```

### 2. Start Development Server
```bash
npm install
npm run dev
```

### 3. Docker
```bash
docker build -t lawexplorer .
docker run -p 3000:3000 lawexplorer
```

### 4. Expose Locally with ngrok
```bash
ngrok start --config=ngrok.yml lawexplorer
```
