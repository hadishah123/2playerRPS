# RPS Multiplayer (Rock Paper Scissors)

## 🎯 Overview
RPS Multiplayer is a simple real-time game where two players can play Rock, Paper, Scissors from different devices by sharing the same Game ID.  
It uses **Node.js**, **Express**, and **Socket.IO** for the backend, and **HTML + Tailwind CSS** for the frontend.


## 📸 Preview
![Gameplay Screenshot](public/assets/screenshot.webp)

## 🛠️ Tech Stack

| Layer       | Technologies                          |
|-------------|----------------------------------------|
| **Frontend**| HTML, TailwindCSS, JavaScript, Socket.IO Client |
| **Backend** | Node.js, Express, Socket.IO            |
| **Styling** | Tailwind CSS (via CDN)                 |
| **Deployment** | Render / Railway (WebSocket-friendly) |


## 📁 Folder Structure
```bash
rps-multiplayer/
├── package.json
├── server.js
├── README.md
└── public/
    ├── index.html
    ├── style.css
    └── script.js
```

## ⬇️ Installation
```bash
npm install
```
## 🧑‍💻 Run (development)
```bash
npm run dev
# or
npm start
```
## Multiplayer Game Setup (Localhost)

## 🕹️ How to Play Locally

1. Open `http://localhost:3000` in **two devices** or **two browser tabs**.
2. On the first tab/device:
   - Click **"Create Game"**.
   - Note the generated **Game ID**.
3. On the second tab/device:
   - Enter the same **Game ID**.
   - Click **"Join Game"** to connect.

---

## ⚠️ Important Notes

- **Room Storage**:  
  Rooms are stored **in memory**. This means data is lost when the server restarts.  
  For production, use **Redis** or a **persistent database** to handle:
  - Room persistence
  - Scaling across multiple server instances

- **Player Limit**:  
  Each room is limited to **2 players**.

---

## 🚀 Deployment Tips

To deploy the app, make sure your hosting platform supports **WebSockets**.

### Supported Hosting Platforms:
- [Render](https://render.com/)
- [Railway](https://railway.app/)
- [Fly.io](https://fly.io/)
- [Heroku](https://www.heroku.com/) (requires proper WebSocket configuration)

> ✅ Always configure WebSockets properly in production environments for real-time communication.

---

## 🤝 Contributing

Pull requests are welcome!  
For major changes, please open an issue first to discuss what you’d like to change.

---

## 🪪 License

MIT License © 2025 [Hadi Shah](https://github.com/hadishah123)