# Antigravity OS

A premium, web-based operating system built with React, Vite, and Tailwind CSS. Featuring a dual-pane File Explorer, professional code editor (VS Code integration), and a suite of productivity tools.

## 🚀 Features

- **File Explorer**: Professional UI with glassmorphism, sorting, selection, and VFS integration.
- **Development Tools**: Integrated VS Code-like editor and Terminal.
- **Productivity**: Notepad, Word, Excel, and PowerPoint clones.
- **Entertainment**: Dino Game and Browser.
- **System**: Custom Window Manager, Start Menu, and dynamic backgrounds.

## 🛠 Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend**: Express.js, PostgreSQL (via Docker), MinIO (Storage).
- **Deployment**: Docker & Docker Compose.

## 📦 Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js (for local development)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/yashdesai05/F15-OS.git
   cd F15-OS
   ```

2. Start the services with Docker Compose:
   ```bash
   docker-compose up -d --build
   ```

3. Open your browser and navigate to:
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`

## ⌨️ Shortcuts

- `Ctrl + Alt + Shift + R`: Emergency Reset (Clears LocalStorage and reloads).
- `Alt + Tab`: Switch between active windows.

## 📄 License

Distributed under the MIT License.
