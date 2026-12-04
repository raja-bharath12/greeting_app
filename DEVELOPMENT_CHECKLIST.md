# WISHORA Development Checklist

## Phase 1: Foundation & Design System
- [x] Complete directory structure (`frontend/`, `backend/`, `video-engine/`, `infrastructure/`)
- [x] Environment configuration (`.env.example`) and Docker/Nginx orchestration
- [x] Consistent light & dark theme design tokens, typography (including Tamil/Hindi/Malayalam/Telugu fonts), reusable UI components
- [x] Complete Landing Page (Hero, Popular Occasions, Featured Themes, How It Works, Interactive Demo, Testimonials, Pricing, FAQ, Footer)

## Phase 2: Occasion & Theme Management
- [x] Database-driven occasions (13 seeded occasions)
- [x] Theme browser with emotion filters, experience filters, live theme previews, and 25+ seeded themes

## Phase 3: Multi-Step Greeting Editor
- [x] Step 1: Recipient, Sender, Relationship, Language
- [x] Step 2: Message writing + AI generation/rewrite/translation + Tone selector
- [x] Step 3: Photo upload, reorder, caption, delete
- [x] Step 4: Music library selection + AI voice narration / personal voice recording
- [x] Step 5: Experience mode (Classic, Interactive, Cinematic) + Surprise reveal selector + Secret message + Scheduling
- [x] Step 6: Live interactive preview before publishing

## Phase 4: Interactive Animation Engine
- [x] Animated Gift Box, Opening Envelope, Birthday Candles (blow out interaction), Curtain Reveal, Heart-Shaped Lock
- [x] Floating Hearts, Falling Flowers, Fireworks, Confetti, Glowing Particles
- [x] Three.js / React Three Fiber 3D celebration backdrop
- [x] Reduced-motion accessibility support (`prefers-reduced-motion`)

## Phase 5: Spring Boot Backend & Database
- [x] JPA Entities (`User`, `Occasion`, `Theme`, `MusicTrack`, `Greeting`, `GreetingMedia`, `GeneratedVideo`, `SharedLink`, `GenerationJob`, `Payment`, `Subscription`)
- [x] Spring Data JPA repositories & automatic seed data
- [x] Service layer, DTOs, centralized `@RestControllerAdvice` exception handling
- [x] Security (Firebase token verification + dev JWT authentication + role-based Admin access)

## Phase 6: Unique URL & Recipient Viewing
- [x] Secure random slug generation (`https://wishora.com/g/{slug}`)
- [x] QR Code generation + WhatsApp / Copy Link sharing page
- [x] Password protection, expiry, revocation, privacy-conscious open analytics
- [x] Mobile-first distraction-free Recipient Experience (`/g/:slug`)

## Phase 7 & 8: AI Message & Voice Engines
- [x] Google Gemini REST integration via backend (with labelled dev-mode fallback)
- [x] ElevenLabs TTS integration via backend (with labelled dev-mode fallback)

## Phase 9 & 10: Video Engine & Cloud Storage
- [x] Python async Redis worker + FFmpeg renderer (720p/1080p, 16:9/9:16, transitions, audio mix)
- [x] Storage abstraction (AWS S3 + CloudFront signed/public URLs or local storage)

## Phase 11 & 12: Payments, Dashboards & Verification
- [x] Razorpay order creation & HMAC-SHA256 signature verification
- [x] User Dashboard (`My Greetings`) & Admin Dashboard (Occasions, Themes, Music, Jobs, Users, Transactions)
- [x] Backend JUnit tests, frontend production build, and video-engine verification
