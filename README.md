# 📝 DeepSeek Blog

A Node.js-powered blog Q&A application that answers questions by first searching a local Excel knowledge base, then falling back to the DeepSeek AI model via OpenRouter if no match is found.

---

## 🚀 Features

- **Excel-First Lookup** — Queries a local `blog_data.xlsx` file for pre-written answers before hitting the API
- **AI Fallback** — Uses [DeepSeek R1 Zero](https://openrouter.ai/models/deepseek/deepseek-r1-zero:free) via OpenRouter when no Excel match is found
- **Bulk Processing** — A single click processes all questions in the Excel file and saves AI-generated answers back to it
- **Markdown Rendering** — Responses are rendered as formatted HTML using `marked.js`
- **Simple UI** — Clean Bootstrap-based frontend with single-question and bulk-processing modes

---

## 🗂️ Project Structure

```
project-root/
├── public/
│   └── index.html        # Frontend UI
├── blog_data.xlsx         # Excel knowledge base (questions & answers)
├── server.js              # Express backend
├── .env                   # Environment variables (not committed)
└── package.json
```

---

## ⚙️ Setup

### 1. Clone the repository

```bash
git clone https://github.com/your-username/deepseek-blog.git
cd deepseek-blog
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the root directory:

```env
OPENROUTER_API_KEY=your_openrouter_api_key_here
PORT=3000
```

Get your free API key at [openrouter.ai](https://openrouter.ai).

### 4. Prepare the Excel file

Ensure `blog_data.xlsx` exists in the root directory with the following column structure:

| Column A | Column B | Column C |
|----------|----------|----------|
| Question # | Topic / Question | Answer (filled by AI or manually) |

Row 1 is treated as a header and skipped automatically.

### 5. Run the server

```bash
node server.js
```

Open your browser at `http://localhost:3000`.

---

## 🖥️ Usage

### Ask a Single Question
1. Type your question in the input field
2. Click **Ask Single Question**
3. The app first searches the Excel file for a matching topic; if found, it returns that answer. Otherwise, it queries the DeepSeek API.

### Process All Excel Questions
1. Click **Process All Excel Questions**
2. The server iterates every row in `blog_data.xlsx`, sends each question to the DeepSeek API, and writes the response back to Column C
3. Progress is saved every 5 rows to prevent data loss

---

## 🛠️ API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/ask` | Answer a single question (Excel lookup → AI fallback) |
| `POST` | `/process-questions` | Bulk-process all questions in the Excel file |
| `GET` | `/excel-check` | Check if the Excel file exists and return its metadata |

---

## 📦 Dependencies

| Package | Purpose |
|---------|---------|
| `express` | Web server |
| `exceljs` | Read/write `.xlsx` files |
| `marked` | Markdown to HTML conversion |
| `cors` | Cross-origin request handling |
| `dotenv` | Environment variable management |

---

## ⚠️ Notes

- The free DeepSeek model on OpenRouter may have rate limits; a 1-second delay is added between bulk requests to stay within limits.
- API keys should **never** be hardcoded in `index.html` or committed to version control. Use the `.env` file and the server as a proxy.
- Add `.env` and `blog_data.xlsx` to your `.gitignore` if they contain sensitive data.

---

## 📄 License

MIT
