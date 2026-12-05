-- WISHORA Initial MySQL Schema
CREATE DATABASE IF NOT EXISTS wishora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE wishora;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    firebase_uid VARCHAR(128) UNIQUE,
    password_hash VARCHAR(255),
    role VARCHAR(32) NOT NULL DEFAULT 'USER',
    avatar_url VARCHAR(512),
    subscription_plan VARCHAR(32) NOT NULL DEFAULT 'FREE',
    blocked BOOLEAN NOT NULL DEFAULT FALSE,
    blocked_reason VARCHAR(255),
    blocked_at TIMESTAMP NULL,
    last_login_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS occasions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(80) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    category VARCHAR(64) NOT NULL,
    preview_image_url VARCHAR(512),
    icon_name VARCHAR(64),
    display_order INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS music_tracks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(160) NOT NULL,
    artist VARCHAR(120),
    mood VARCHAR(64),
    occasion_tag VARCHAR(64),
    duration_seconds INT NOT NULL DEFAULT 30,
    audio_url VARCHAR(512) NOT NULL,
    license_type VARCHAR(64) NOT NULL DEFAULT 'ROYALTY_FREE',
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS themes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    occasion_id BIGINT NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    emotion_tag VARCHAR(40) NOT NULL DEFAULT 'special',
    experience_type VARCHAR(32) NOT NULL DEFAULT 'INTERACTIVE',
    preview_image_url VARCHAR(512),
    is_premium BOOLEAN NOT NULL DEFAULT FALSE,
    price_inr INT NOT NULL DEFAULT 0,
    recommended_music_id BIGINT,
    config_json TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_theme_occasion FOREIGN KEY (occasion_id) REFERENCES occasions(id) ON DELETE CASCADE,
    CONSTRAINT fk_theme_music FOREIGN KEY (recommended_music_id) REFERENCES music_tracks(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS greetings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    public_id VARCHAR(64) NOT NULL UNIQUE,
    user_id BIGINT,
    occasion_id BIGINT NOT NULL,
    theme_id BIGINT NOT NULL,
    music_id BIGINT,
    recipient_name VARCHAR(120) NOT NULL,
    sender_name VARCHAR(120) NOT NULL,
    relationship VARCHAR(80),
    tone VARCHAR(60),
    language VARCHAR(40) NOT NULL DEFAULT 'English',
    emotion VARCHAR(40),
    message TEXT NOT NULL,
    secret_message TEXT,
    surprise_reveal_type VARCHAR(40) NOT NULL DEFAULT 'GIFT_BOX',
    experience_type VARCHAR(32) NOT NULL DEFAULT 'INTERACTIVE',
    voice_narration_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    voice_id VARCHAR(80),
    voice_audio_url VARCHAR(512),
    custom_voice_url VARCHAR(512),
    video_resolution VARCHAR(16) NOT NULL DEFAULT '1080p',
    video_aspect_ratio VARCHAR(16) NOT NULL DEFAULT '16:9',
    duration_seconds INT NOT NULL DEFAULT 30,
    status VARCHAR(32) NOT NULL DEFAULT 'DRAFT',
    scheduled_at TIMESTAMP NULL,
    blocked BOOLEAN NOT NULL DEFAULT FALSE,
    blocked_reason VARCHAR(255),
    blocked_at TIMESTAMP NULL,
    blocked_by VARCHAR(180),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_greeting_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_greeting_occasion FOREIGN KEY (occasion_id) REFERENCES occasions(id),
    CONSTRAINT fk_greeting_theme FOREIGN KEY (theme_id) REFERENCES themes(id),
    CONSTRAINT fk_greeting_music FOREIGN KEY (music_id) REFERENCES music_tracks(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS greeting_media (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    greeting_id BIGINT NOT NULL,
    media_type VARCHAR(24) NOT NULL,
    media_url VARCHAR(512) NOT NULL,
    storage_key VARCHAR(255),
    caption VARCHAR(255),
    sort_order INT NOT NULL DEFAULT 0,
    file_size_bytes BIGINT,
    mime_type VARCHAR(100),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_media_greeting FOREIGN KEY (greeting_id) REFERENCES greetings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS generated_videos (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    greeting_id BIGINT NOT NULL,
    video_url VARCHAR(512),
    thumbnail_url VARCHAR(512),
    storage_key VARCHAR(255),
    resolution VARCHAR(16) NOT NULL DEFAULT '1080p',
    aspect_ratio VARCHAR(16) NOT NULL DEFAULT '16:9',
    duration_seconds INT NOT NULL DEFAULT 30,
    file_size_bytes BIGINT,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_video_greeting FOREIGN KEY (greeting_id) REFERENCES greetings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS shared_links (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    greeting_id BIGINT NOT NULL,
    slug VARCHAR(32) NOT NULL UNIQUE,
    is_public BOOLEAN NOT NULL DEFAULT TRUE,
    password_hash VARCHAR(255),
    expires_at TIMESTAMP NULL,
    revoked BOOLEAN NOT NULL DEFAULT FALSE,
    open_count BIGINT NOT NULL DEFAULT 0,
    first_opened_at TIMESTAMP NULL,
    last_opened_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_link_greeting FOREIGN KEY (greeting_id) REFERENCES greetings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS generation_jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_uuid VARCHAR(64) NOT NULL UNIQUE,
    greeting_id BIGINT NOT NULL,
    job_type VARCHAR(32) NOT NULL DEFAULT 'VIDEO_RENDER',
    status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    progress INT NOT NULL DEFAULT 0,
    stage_message VARCHAR(255),
    error_message TEXT,
    result_video_url VARCHAR(512),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_job_greeting FOREIGN KEY (greeting_id) REFERENCES greetings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    greeting_id BIGINT,
    razorpay_order_id VARCHAR(120) NOT NULL UNIQUE,
    razorpay_payment_id VARCHAR(120),
    razorpay_signature VARCHAR(255),
    amount_inr INT NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    plan_type VARCHAR(32) NOT NULL,
    payment_status VARCHAR(32) NOT NULL DEFAULT 'CREATED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_payment_greeting FOREIGN KEY (greeting_id) REFERENCES greetings(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    plan_id VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expiry_date TIMESTAMP NULL,
    CONSTRAINT fk_sub_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_greetings_user ON greetings(user_id);
CREATE INDEX idx_shared_links_slug ON shared_links(slug);
CREATE INDEX idx_generation_jobs_uuid ON generation_jobs(job_uuid);
CREATE INDEX idx_themes_occasion ON themes(occasion_id);
