# WISHORA — Every Emotion Deserves an Experience

WISHORA is an AI-powered personalised digital greeting and interactive experience platform. Users can select an occasion, pick a rich visual theme, personalise messages (manually or with Google Gemini), upload photographs, add background music or AI/recorded voice narration, render interactive or cinematic MP4 greetings asynchronously via FFmpeg + Redis, and share unique links (`/g/:slug`) and QR codes with recipients who can view them without creating an account.

---

## Architecture Overview

```
WISHORA (c:\$websites\MSS)
├── frontend/               # React 18 + Vite + Tailwind CSS + Framer Motion + Three.js
├── backend/                # Java 21 + Spring Boot 3 + Spring Security + JPA + MySQL/Redis
├── video-engine/           # Python async Redis worker + FFmpeg template renderer
├── infrastructure/         # Dockerfiles, Docker Compose, Nginx reverse proxy, MySQL init
├── .env.example            # All required & optional environment variables
├── DEVELOPMENT_CHECKLIST.md
└── README.md
```

---

## Core Features

- **13+ Database-Driven Occasions**: Birthday, Anniversary, Wedding, Friendship, Valentine's Day, Graduation, Christmas, New Year, Pongal, Diwali, Thank You, Congratulations, Family Wishes — extensible via Admin Dashboard.
- **25+ Rich Visual Themes**: Configured via JSON animation presets, gradients, typography, particle effects, and emotion tags (`smile`, `emotional`, `special`, `surprise`, `laugh`).
- **3 Experience Modes**:
  1. **Classic Experience**: Animated greeting card, personalised typography, photo gallery, background music.
  2. **Interactive Experience**: Surprise reveal (`GIFT_BOX`, `CANDLES`, `ENVELOPE`, `CURTAIN`, `HEART_LOCK`), click interactions, multi-screen storytelling, secret message unlock, Three.js 3D particles/confetti.
  3. **Cinematic AI Experience**: AI-generated message + optional ElevenLabs voice narration + async FFmpeg MP4 rendering (720p/1080p, 16:9 or 9:16).
- **Regional & Multi-Language Support**: English, Tamil, Hindi, Malayalam, Telugu with dedicated font stacks and Gemini generation prompts.
- **Unique Shareable Links & QR Codes**: `https://wishora.com/g/{slug}` with optional password protection, expiry, revocation, WhatsApp sharing, and privacy-respecting open analytics.
- **Payments & Plans**: Razorpay integration (`FREE`, `PREMIUM`, `SPECIAL`) with backend HMAC-SHA256 signature verification.
- **Transparent Development Mode**: When external API keys (Gemini, ElevenLabs, AWS S3, Firebase, Razorpay) or local daemons (MySQL/Redis/FFmpeg) are unconfigured, Wishora runs in a clearly labelled development mode with local file storage, deterministic templates, and simulated job progression so every flow works end-to-end.

---

## Quick Start (Local Development)

### 1. Environment Setup
Copy `.env.example` to `.env` and fill in any API keys you have:
```bash
cp .env.example .env
```

### 2. Backend (Spring Boot — Java 21 + Maven)
```bash
cd backend
mvn spring-boot:run
```
Runs on `http://localhost:8080` (uses H2 in-memory MySQL-compatible DB in `dev` profile by default, or MySQL when `SPRING_PROFILES_ACTIVE=prod` / `MYSQL_HOST` is set).

### 3. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173` and proxies `/api` and `/uploads` to `http://localhost:8080`.

### 4. Video Engine Worker (Python + Redis + FFmpeg)
```bash
cd video-engine
pip install -r requirements.txt
python workers/video_worker.py
```

### 5. Full Stack via Docker Compose
```bash
cd infrastructure/docker
docker compose up --build
```
Serves the entire platform via Nginx at `http://localhost:80`.

---

## Key Endpoints

| Area | Endpoint | Description |
|---|---|---|
| Health | `GET /api/health` | Service status & active integration modes |
| Occasions | `GET /api/occasions` | List active occasions & theme counts |
| Themes | `GET /api/themes?occasionId=...&emotion=...` | Filter themes by occasion/emotion |
| Music | `GET /api/music` | List licensed background music tracks |
| AI Message | `POST /api/ai/generate-message` | Generate/rewrite/translate wish via Gemini |
| AI Voice | `POST /api/ai/generate-voice` | Synthesize narration via ElevenLabs |
| Media Upload | `POST /api/media/upload` | Upload photos/audio (S3 or local storage) |
| Greetings | `POST /api/greetings`, `PUT /api/greetings/{id}` | Create/update greeting drafts |
| Publish | `POST /api/greetings/{id}/publish` | Publish greeting & generate unique slug |
| Video Jobs | `POST /api/videos/generate`, `GET /api/videos/jobs/{jobUuid}` | Queue & poll async video rendering |
| Public View | `GET /api/public/greetings/{slug}` | Recipient view (optional password check) |
| Payments | `POST /api/payments/create-order`, `POST /api/payments/verify` | Razorpay checkout & signature verification |
| Admin | `GET/POST/PUT/DELETE /api/admin/**` | Manage occasions, themes, music, jobs, users |
