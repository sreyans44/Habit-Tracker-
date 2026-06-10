# HabitFlow - Habit Tracker Website Project Report

## 1. Introduction

HabitFlow is a full-stack habit tracker website developed as a Web Technology project. The application helps users create daily habits, mark habits as completed, view progress, and analyze weekly performance. The project demonstrates the use of frontend technologies, backend API development, and database integration.

## 2. Objectives

- To design a modern and responsive habit tracker interface.
- To implement frontend functionality using HTML, CSS, and JavaScript.
- To create backend REST API routes using Node.js.
- To store habit data using MySQL.
- To provide a fallback storage option using JSON/localStorage for simple demonstrations.
- To display habit statistics such as total habits, completed habits, streaks, and weekly completion rate.

## 3. Technologies Used

| Layer | Technology |
| --- | --- |
| Structure | HTML5 |
| Styling | CSS3 |
| Frontend Logic | JavaScript |
| Backend | Node.js |
| API Style | REST API |
| Database | MySQL |
| Fallback Storage | JSON file and browser localStorage |
| Editor | Visual Studio Code |

## 4. Existing System

Many students track habits manually using notebooks or simple notes apps. These methods are not interactive and do not provide automatic statistics, streak calculation, or weekly progress analysis. Manual tracking is also easy to forget and difficult to maintain over time.

## 5. Proposed System

The proposed system is a web-based habit tracker where users can:

- Add a habit with name, category, target, and color.
- Mark habits as completed for the current day.
- Delete habits.
- Filter habits by category.
- View habit statistics on a dashboard.
- View analytics such as weekly completion and category breakdown.
- Store data in MySQL through the backend.

## 6. System Architecture

The application follows a simple client-server architecture.

```text
User Browser
    |
Frontend: HTML, CSS, JavaScript
    |
Backend: Node.js REST API
    |
Database: MySQL
```

The frontend sends requests to the backend API. The backend processes the request and stores or retrieves data from MySQL.

## 7. Database Design

The MySQL database contains two main tables.

### habits

Stores the main habit information.

| Field | Description |
| --- | --- |
| id | Unique habit ID |
| name | Habit name |
| category | Habit category |
| color | Habit color |
| target | Daily target |
| created_at | Habit creation date |

### habit_completions

Stores the dates on which habits are completed.

| Field | Description |
| --- | --- |
| habit_id | Linked habit ID |
| completion_date | Date of completion |

## 8. API Routes

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/habits` | Fetch all habits |
| POST | `/api/habits` | Add a new habit |
| PUT | `/api/habits/:id/toggle` | Toggle habit completion |
| DELETE | `/api/habits/:id` | Delete a habit |

## 9. Modules

### Frontend Module

The frontend is located inside the `public` folder. It includes:

- `index.html` for page structure.
- `styles.css` for responsive UI styling.
- `app.js` for user interaction and API calls.

### Backend Module

The backend is implemented in `server.js`. It serves static frontend files and handles API requests.

### Database Module

The `database.js` file manages storage operations. It supports MySQL when configured and JSON file storage as a fallback.

## 10. Key Features

- Dashboard with habit statistics.
- Habit creation form.
- Habit completion toggle.
- Category filter.
- Habit library page.
- Analytics page.
- Settings page.
- MySQL database support.
- Live Server support using browser localStorage.

## 11. Testing

The project was tested for:

- Frontend page loading.
- Habit creation.
- Habit completion toggle.
- Habit deletion.
- Category filter.
- API response from `/api/habits`.
- JSON fallback mode.
- MySQL integration readiness through schema and backend connection code.

## 12. Advantages

- Simple and easy-to-use interface.
- Demonstrates complete frontend and backend workflow.
- Uses REST API concepts.
- Supports persistent storage with MySQL.
- Can also run with VS Code Live Server for frontend demonstration.

## 13. Limitations

- User login is not implemented.
- Multi-user support is not implemented.
- Reminder notifications are not included.
- Advanced reports and calendar views can be added in future.

## 14. Future Scope

- Add user authentication.
- Add monthly calendar tracking.
- Add email or browser reminders.
- Add charts for long-term progress.
- Add export to PDF or CSV.
- Add role-based admin panel.

## 15. Conclusion

HabitFlow is a complete Web Technology project that demonstrates frontend design, JavaScript interactivity, backend API development, and MySQL database integration. It provides a practical solution for habit tracking while showcasing important full-stack web development concepts.

