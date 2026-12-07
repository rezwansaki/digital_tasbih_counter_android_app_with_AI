# Sakina Tasbih

**Sakina Tasbih** is a digital Tasbih counter Android application designed to provide a simple, peaceful, and user-friendly experience for daily Dhikr.

## Features

- Digital Tasbih Counter
- Preset Tasbih options
- Custom Tasbih
- Counting Target
- Tasbih History
- Reset Counter
- Theme Customization
- Offline Support
- Local Data Storage

## Technology Stack

- **Frontend:** HTML, CSS, JavaScript
- **UI Framework:** Tailwind CSS
- **Build Tool:** Vite
- **Mobile Framework:** Capacitor
- **Database:** SQLite
- **Icons:** Material Symbols
- **Fonts:** Noto Sans, Noto Serif, Spline Sans Mono

## Project Information

| Item | Details |
|---|---|
| App Name | Sakina Tasbih |
| Package ID | `com.sakina.tasbih` |
| Project Type | Android Application |
| Version | 1.0.0 |
| License | Not specified |

## Requirements

- Node.js
- Java JDK
- Android SDK
- Gradle Wrapper

## Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the project directory:

```bash
cd digital_tasbih_counter_android_app_with_AI
```

Install dependencies:

```bash
npm install
```

## Run Development Server

```bash
npm run dev
```

## Build Web Application

```bash
npm run build
```

## Android Development

Sync the web application with the Android project:

```bash
npx cap sync android
```

Build and test the Android application using the project's Gradle Wrapper.

## Project Structure

```text
digital_tasbih_counter_android_app_with_AI/
│
├── android/
├── public/
│   └── assets/
├── src/
│   └── db/
├── index.html
├── package.json
├── package-lock.json
├── capacitor.config.ts
├── vite.config.js
└── .gitignore
```

## Data Storage

The application uses SQLite for local data storage.

Database name: `sakina_tasbih`

The database stores Tasbih items, counting history, and application settings.

## Developer

**Md. Rezwan Saki Alin**

---

*Built with care using modern web technologies and Capacitor.*