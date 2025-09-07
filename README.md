# Memora — Portfolio Snapshot

> This repository is my **portfolio snapshot** of Memora.  
> The canonical production repo is maintained by the client.  
> Secrets and credentials have been removed.

Memora is a cross-platform **React Native (Expo)** + **Firebase** app for recording, sharing, and revisiting video memories between two roles:
- **Story Seeker** (requests prompts)
- **Story Teller** (records and sends video stories)

## ✨ Highlights
- **Expo + React Native** for iOS/Android
- **Firebase** (Auth, Firestore, Storage) with REST-based Auth support for compatibility with Expo Go
- **Cloud Functions + FCM** notifications (prompt sent/answered, nudge reminders)
- **Role-based flows** (Seeker, Teller, Both)
- **Invite code connections** (secure request/accept)
- **Prompt scheduling** (daily/weekly/biweekly/monthly)
- **Video upload & playback** (Firebase Storage + local caching)
- **Real-time UI** with Firestore `onSnapshot`
- **Emoji reactions** on viewed videos
- **Clean UI** with themed colors and Quicksand fonts

## 🧭 Core Features (Snapshot)
- **Sign up & roles**: toggle roles at signup; language selection
- **Connections**: Seeker connects to a Teller via invite code; Teller accepts/denies
- **Prompt flow**:
  - Seeker selects categories/questions and a frequency
  - Cloud Functions schedule and send prompts (one at a time)
  - Teller records a video response; upload to Storage; response linked to the original prompt
- **Media**:
  - Seeker sees *New* vs *Viewed* stories
  - Teller sees sent stories, with the Seeker’s reaction if any
- **Notifications** (FCM): new prompt, answered prompt, gentle reminder for unanswered prompts
- **Settings**: theme, language, (portfolio-safe) delete account flow

> Note: This repository excludes private assets (API keys, service accounts, etc.). Some screens include placeholder logic where production services are required.

## 🏗️ Tech Stack
- **Frontend**: React Native (Expo), React Navigation, Context for Theme/Fonts
- **Backend**: Firebase Firestore, Cloud Functions (Node), Firebase Storage
- **Auth**: Firebase (REST-based Auth used for Expo Go compatibility)
- **Media**: `expo-camera` (record), `expo-video` (playback), local caching
- **Notifications**: FCM + Cloud Functions
- **Tooling**: EAS (builds), GitHub

## 🚀 Getting Started (Local)
1. **Clone**
   ```bash
   git clone https://github.com/<your-username>/Memora-portfolio.git
   cd Memora-portfolio
