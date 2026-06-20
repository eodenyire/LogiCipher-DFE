# Phase 6: Multi-Tenant Secure Cryptographic Gateway - Implementation Spec

## Overview
Transform LogiCipher-DFE into an enterprise-grade multi-tenant system with web UI, authentication, and separate Sender/Receiver workflows.

## Architecture Layers

### Layer 1: Frontend SPA (React)
- **Tech:** React + TypeScript + Vite
- **Pages:**
  - Landing/Auth (Sign Up, Login)
  - Sender Dashboard (English → Binary)
  - Receiver Dashboard (Binary → English)
  - User Profile/Settings

### Layer 2: Middleware & Auth Server (Node.js/Express)
- **Tech:** Express.js + SQLite + bcrypt + JWT
- **Features:**
  - User registration & login with bcrypt hashing
  - JWT-based session management
  - Multi-tenancy isolation (user data segregation)
  - API endpoints for auth & file processing
  - Streaming integration with Prolog engine

### Layer 3: Prolog Microservice
- **Status:** Stateless encryption/decryption engine
- **Endpoints:**
  - `/api/v1/encrypt` - Accept file stream + key, return encrypted binary
  - `/api/v1/decrypt` - Accept binary stream + key, return plaintext

## Implementation Tasks

### Phase 6.1: Project Setup & Infrastructure
- [ ] Initialize Node.js/Express backend project
- [ ] Initialize React frontend project with Vite
- [ ] Set up SQLite database schema (users table)
- [ ] Configure environment variables and secrets

### Phase 6.2: Backend Authentication Layer
- [ ] User registration endpoint with bcrypt hashing
- [ ] User login endpoint with JWT token generation
- [ ] Middleware for JWT verification
- [ ] User profile endpoint (get current user)
- [ ] Error handling and validation

### Phase 6.3: Frontend Authentication & Layout
- [ ] Landing page with Sign Up / Login forms
- [ ] Protected routes using JWT tokens
- [ ] Main dashboard router (Sender vs Receiver)
- [ ] User profile/logout functionality
- [ ] Persistent session management (localStorage)

### Phase 6.4: Sender Channel Implementation
- [ ] Sender dashboard UI with drag-drop file upload
- [ ] Numeric key input field with validation
- [ ] File type validation (.txt, .csv, .json, .eml)
- [ ] API integration: POST to backend with file + key
- [ ] Backend streams to Prolog `/api/v1/encrypt`
- [ ] Response handling and binary download

### Phase 6.5: Receiver Channel Implementation
- [ ] Receiver dashboard UI with file upload
- [ ] Key input field for decryption
- [ ] API integration: POST to backend with file + key
- [ ] Backend streams to Prolog `/api/v1/decrypt`
- [ ] Error handling for key mismatch
- [ ] Plain text preview & download

### Phase 6.6: Testing & Validation
- [ ] Identity verification: password_vault.json with key 998844
- [ ] Diff validation on encrypted/decrypted output
- [ ] Error handling for incorrect keys
- [ ] Multi-user isolation testing
- [ ] Session token expiration

## Acceptance Criteria
1. Users can register, login, and access role-specific dashboards
2. Sender can upload file + key, download encrypted binary
3. Receiver can upload binary + key, decrypt with preview
4. Identity parity verified via diff on test payload
5. Incorrect key triggers graceful error (no Prolog crash)
6. User data is isolated per tenant
