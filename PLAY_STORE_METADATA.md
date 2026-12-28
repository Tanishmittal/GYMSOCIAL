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
• Discover local gym spots, reviews, and community events.

💬 REAL-TIME MESSAGING & SOCIAL HUBS
• Chat with workout partners, share tips, and plan gym sessions in real-time.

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
  - **Notes**: Full access to feed, workout logging, explore page, and profile settings.

---

## 4. Google Play Data Safety Questionnaire Guide

Copy these answers into the **Data Safety** section:

### Data Collection & Sharing Overview:
- **Does your app collect or share any of the required user data types?**: **Yes**
- **Is all of the user data collected by your app encrypted in transit?**: **Yes** (Supabase HTTPS / TLS 1.3 encryption)
- **Do you provide a way for users to request that their data be deleted?**: **Yes** (In-app **Settings → Delete Account** and public web page at `https://gymsocial.in/delete-account`; immediate permanent deletion in the app, with separate media cleanup and manual verification for email requests)

### Specific Data Types Collected:
1. **Personal Info**:
   - **Name & Email Address**: Collected for *App Functionality* and *Account Management*.
2. **Health and Fitness**:
   - **Fitness info** (workout logs, reps, weights, exercise routines, nutrition targets, and meal logs): Collected for *App Functionality* and *Analytics*.
3. **Photos and Videos**:
   - **Photos** (post photos, avatar image uploads, and optional meal photos sent for AI nutrition estimation): Collected for *App Functionality* (user-initiated uploads only).
4. **Messages**:
   - **In-app messages**: Collected for *App Functionality* (direct chat communication between users).
5. **Location**:
   - **Approximate location** (IP-derived city-level location, no GPS permission requested): Used temporarily for *App Functionality* (nearby gym discovery).
6. **App info and performance**:
   - **Crash logs & diagnostics**: Collected for *Analytics* and *App Performance*.

---

## 5. Version 1.0.1 Release Notes

```text
Welcome to GymSocial 1.0.1!
• Complete workout tracker with custom routine builder and progress analytics
• Nutrition logging with custom targets and optional AI meal analysis
• Discover nearby gyms and community events
• Gym following, real-time chat, and push notifications
• In-app instant account deletion and updated privacy controls
```
