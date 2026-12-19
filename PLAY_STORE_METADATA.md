# GymSocial — Google Play Store Listing & Compliance Guide

This document contains all the exact text, descriptions, and answers ready to copy-paste directly into your **Google Play Console**.

---

## 1. Store Listing Details

### App Title
```text
GymSocial: Workout & Fitness
```
*(Max 30 characters: 28/30 used)*

### Short Description
```text
Track workouts, connect with gym enthusiasts, and level up your fitness journey.
```
*(Max 80 characters: 79/80 used)*

### Full Description
```text
GymSocial is the ultimate all-in-one fitness and social companion designed for gym enthusiasts, athletes, and fitness creators.

Whether you're hitting personal records, discovering new workout routines, or connecting with fellow fitness lovers, GymSocial keeps you motivated and accountable.

🔥 KEY FEATURES:

🏋️ WORKOUT & EXERCISE TRACKING
• Log your sets, reps, weights, and rest times effortlessly.
• Explore interactive workout routines and routines tailored for every fitness level.
• Interactive 3D visualization and exercise guides.

👥 VIBRANT FITNESS COMMUNITY & FEED
• Share your workout milestones, gym photos, and progress updates.
• Like, comment, and engage with posts from a positive, fitness-focused community.
• Discover local gym spots, reviews, and community challenges.

💬 REAL-TIME MESSAGING & SOCIAL HUBS
• Chat with workout partners, share tips, and plan gym sessions in real-time.
• Creator Hub: Follow top trainers, fitness creators, and certified coaches.

📊 PROGRESS ANALYTICS & GOAL SETTING
• Set daily goals for calories, workouts, hydration, and active minutes.
• Visual dashboards and progress tracking to celebrate every milestone.

🔒 PRIVACY & SECURITY FIRST
• Secure authentication and cloud data syncing.
• Granular control over what you share with the community.

Download GymSocial today and take your fitness journey to the next level!
```

---

## 2. Categorization & Contact Details

- **Application Type**: App
- **Category**: Health & Fitness
- **Package Name / Application ID**: `com.gymsocial.app`
- **Website URL**: `https://gymsocial.in`
- **Privacy Policy URL**: `https://gymsocial.in/privacy-policy.html`
- **Account Deletion URL**: `https://gymsocial.in/delete-account`
- **Support Email**: `support@gymsocial.in`
- **Tags**: Fitness, Social Networking, Health, Workout Planner
- **Target Age Group**: 18 and over (or 13+)

---

## 3. App Access Instructions (For Google Reviewers)

When Google asks *"Are all features accessible without logging in?"*:
- Select: **All or some functionality is restricted**
- Click **Add instructions**:
  - **Title**: Reviewer Demo Account
  - **Account name / Username**: `reviewer@gymsocial.app` *(or your test account)*
  - **Password**: `GymSocialDemo2026!` *(or your test account password)*
  - **Notes**: Full access to feed, workout player, explore page, and profile settings.

---

## 4. Google Play Data Safety Questionnaire Guide

Copy these answers into the **Data Safety** section:

### Data Collection & Sharing Overview:
- **Does your app collect or share any of the required user data types?**: **Yes**
- **Is all of the user data collected by your app encrypted in transit?**: **Yes** (Supabase HTTPS / TLS 1.3 encryption)
- **Do you provide a way for users to request that their data be deleted?**: **Yes** (In-app **Settings → Delete Account** and public web page at `https://gymsocial.in/delete-account`; soft deletion with immediate hiding and a 1-month reactivation window before permanent removal)

### Specific Data Types Collected:
1. **Personal Info**:
   - **Name & Email Address**: Collected for *App Functionality* and *Account Management*.
2. **Health and Fitness**:
   - **Fitness info** (workout logs, reps, weights, exercise routines): Collected for *App Functionality* and *Analytics*.
3. **Photos and Videos**:
   - **Photos** (post photos, avatar image uploads): Collected for *App Functionality* (user-initiated uploads only).
4. **Messages**:
   - **In-app messages**: Collected for *App Functionality* (direct chat communication between users).
5. **App info and performance**:
   - **Crash logs & diagnostics**: Collected for *Analytics* and *App Performance*.

---

## 5. Version 1.0.0 Release Notes

```text
Welcome to GymSocial 1.0.0!
• Complete workout tracker with custom routine builder
• Interactive social feed to share fitness achievements
• Real-time chat with gym partners and community members
• Progress dashboard and hydration tracker
• Performance optimizations and smooth light-mode UI
```
