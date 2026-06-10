# HabitFlow - Habit Tracker Website

HabitFlow is a full-stack habit tracker website for a Web Technology college project. It uses HTML, CSS, and JavaScript for the frontend, plus a Node.js backend API with MySQL or JSON storage.

## Features

- Add habits with category, target, and custom color
- Mark habits complete for the current day
- Delete habits
- Filter habits by category
- View total habits, completed habits, best streak, and weekly completion rate
- Clean dashboard UI inspired by Google apps and Notion
- Backend API can store data in MySQL
- JSON storage remains available as a simple fallback

## Technologies Used

- HTML5
- CSS3
- JavaScript
- Node.js
- REST API
- MySQL
- JSON file storage fallback

## MySQL Setup

1. Install MySQL Server on your device if it is not already installed.
2. Run this PowerShell setup script from the project folder:

```powershell
powershell -ExecutionPolicy Bypass -File database\setup_mysql.ps1
```

It will ask for your MySQL username and password, create the database tables, and generate a `.env` file.

### Manual MySQL Setup

You can also set up MySQL manually.

1. Open MySQL Workbench or the MySQL command line.
2. Run the SQL file:

```sql
database/schema.sql
```

3. Copy `.env.example` to `.env`.
4. Update `.env` with your MySQL username and password:

```text
STORAGE_DRIVER=mysql
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_mysql_password
MYSQL_DATABASE=habitflow_db
```

6. Install Node dependencies:

```bash
npm install
```

## How To Run

### Recommended Full-Stack Run

1. Double-click `start-habitflow.bat`.
2. Open this URL in your browser:

```text
http://localhost:3000
```

Alternative terminal command:

```bash
npm start
```

If `npm` is not available but Node.js is available, run:

```bash
node server.js
```

If PowerShell blocks the batch/script, run:

```powershell
powershell -ExecutionPolicy Bypass -File start-habitflow.ps1
```

Then open:

```text
http://localhost:3000
```

In this mode, the website uses the Node.js backend and stores data in `data/habits.json`.

If `STORAGE_DRIVER=mysql` is set in `.env`, the website stores data in MySQL instead.

### VS Code Live Server Run

You can also right-click `public/index.html` and open it with Live Server. In this mode, the frontend will still work, but it stores habits in the browser using `localStorage` because Live Server does not run the Node.js backend.

## Backend API Routes

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/habits` | Get all habits |
| POST | `/api/habits` | Add a new habit |
| PUT | `/api/habits/:id/toggle` | Toggle today's completion status |
| DELETE | `/api/habits/:id` | Delete a habit |

## Database Tables

| Table | Purpose |
| --- | --- |
| `habits` | Stores habit details such as name, category, color, target, and creation date |
| `habit_completions` | Stores completed dates for each habit |

## Project Structure

```text
Habit Tracker App/
  public/
    index.html
    styles.css
    app.js
  database/
    schema.sql
  database.js
  server.js
  package.json
  README.md
```
