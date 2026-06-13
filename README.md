# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
# AI Book Generator

AI Book Generator is a web application built with React, Supabase, and Groq AI that helps users generate complete books automatically.

## Features

* Generate book outlines using AI
* Create 8-chapter book structures
* Generate chapter content automatically
* Regenerate outlines based on editor feedback
* Rewrite chapters with custom instructions
* Store data using Supabase
* Modern React frontend
* Node.js backend integration
* Groq API powered content generation

## Technologies Used

### Frontend

* React
* Vite
* JavaScript
* CSS

### Backend

* Node.js
* Express.js

### Database

* Supabase

### AI Model

* Groq API
* Llama 3.3 70B Versatile

## Installation

### Clone the Repository

```bash
git clone <repository-url>
cd ai-book-generator
```

### Install Frontend Dependencies

```bash
npm install
```

### Install Backend Dependencies

```bash
npm install express cors dotenv groq-sdk
```

### Environment Variables

Create a `.env` file:

```env
GROQ_API_KEY=your_groq_api_key
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_supabase_key
```

### Run the Application

Start the frontend:

```bash
npm run dev
```

Start the backend:

```bash
npm start```


## Author

Iman Iftar

## License

This project is for educational and learning purposes.
