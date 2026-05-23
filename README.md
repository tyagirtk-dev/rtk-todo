# 🧠 MindVault - Personal Notes Manager

A modern offline notes application built with Python, Flask, SQLite, HTML, CSS, and JavaScript. Run it directly on Android using Termux or on any desktop with Python installed.

## ✨ Features

- 📝 Create, edit and delete notes
- 🔍 Instant note search
- 📌 Pin important notes
- 🎨 Color-coded organization
- 💾 Automatic local database storage
- 📱 Mobile-friendly interface
- ⚡ Fast Flask REST API
- 🔒 Completely offline and private

---

## 🎥 Demo Video

### Watch Demo

If GitHub supports the embedded video preview, click below:

[▶️ Demo Video](demo.mp4)

Or place the video inside:

```
assets/demo.mp4
```

and use:

```md
[▶️ Watch Demo](assets/demo.mp4)
```

---

## 📸 Screenshots

Add screenshots inside a `screenshots` folder:

```md
![Home](screenshots/home.png)
![Editor](screenshots/editor.png)
```

---

## 🛠 Tech Stack

| Technology | Purpose |
|------------|----------|
| Python | Backend Logic |
| Flask | Web Framework |
| SQLite | Database |
| HTML5 | Structure |
| CSS3 | Styling |
| JavaScript | Frontend Logic |
| Flask-CORS | API Communication |

---

## 📂 Project Structure

```text
mindvault/
│
├── app.py
├── database.py
├── requirements.txt
├── README.md
│
├── static/
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   └── app.js
│   └── favicon.ico
│
├── templates/
│   └── index.html
│
├── data/
│   └── notes.db
│
└── demo.mp4
```

---

## 🚀 Installation

### Clone Repository

```bash
git clone https://github.com/tyagirtk-dev/rtk-todo.git
cd rtk-todo
```

### Install Dependencies

```bash
pip install -r requirements.txt
```

If Flask-CORS is not installed:

```bash
pip install flask-cors
```

### Run Application

```bash
python app.py
```

Open:

```text
http://127.0.0.1:5000
```

---

## 📦 Requirements

```txt
Flask
flask-cors
```

---

## 🔒 Privacy

All notes are stored locally in SQLite.

No cloud storage.

No external tracking.

No internet required.

---

## 📜 License

MIT License

---

## 👨‍💻 Author

RTK
