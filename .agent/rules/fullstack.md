---
trigger: always_on
---

# WORKSPACE RULES: WEB DEVELOPMENT (Full Stack)

# 1. TECH STACK STANDARDS
1.  **Frontend:** React (Functional Components + Hooks only). Avoid Class components.
2.  **Styling:** Use TailwindCSS (or your preferred lib). Ensure responsiveness.
3.  **Backend:** Node.js/Express. Use Async/Await for all database operations.

# 2. ARCHITECTURE & STRUCTURE
4.  **Folder Structure:** Enforce Separation of Concerns.
    * /controllers (Request/Response logic)
    * /services (Business Logic)
    * /models (Database Schemas)
5.  **API Design:** Follow RESTful conventions strictly (GET for retrieval, POST for creation, etc.).
6.  **State Management:** For global state, prefer Context API or simple hooks unless Redux is strictly requested.

# 3. BEST PRACTICES
7.  **Error Handling:** Never swallow errors on the backend. Use a global error handler middleware.
8.  **Validation:** Validate all incoming `req.body` data (suggest libraries like Zod or Joi).