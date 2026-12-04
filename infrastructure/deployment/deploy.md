# WISHORA Deployment Guide

## 1. Frontend (Vercel)
1. Set root directory to `frontend/`.
2. Build command: `npm run build`, Output directory: `dist`.
3. Configure environment variables:
   - `VITE_API_BASE_URL=https://api.wishora.com`
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`
   - `VITE_RAZORPAY_KEY_ID`

## 2. Backend & Video Engine (AWS EC2 + Docker)
1. Provision an EC2 instance (`t3.medium` or larger when running FFmpeg workers).
2. Install Docker and Docker Compose.
3. Copy `.env.example` to `.env` with production MySQL, Redis, AWS S3, CloudFront, Gemini, ElevenLabs, Firebase, and Razorpay secrets.
4. Start the full stack:
   ```bash
   cd infrastructure/docker
   docker compose up -d --build
   ```

## 3. AWS S3 & CloudFront
- Keep the S3 bucket private (block all public ACLs).
- Serve `/uploads/` and `/videos/` through CloudFront Origin Access Control (OAC) or backend-generated signed URLs.
