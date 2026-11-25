# CITECH LMS — Frontend

The learning management portal: admin console (courses, batches, students,
question bank, materials, recordings, mock exams, workshops, payments,
announcements) and the student portal (lessons, materials, practice questions,
mock exams, payments). Next.js (App Router) + Tailwind CSS v4.

## Getting started

```bash
cp .env.example .env.local   # point NEXT_PUBLIC_API_URL at the CITECH LMS backend
npm install
npm run dev                  # http://localhost:3000
```

## Theme

- Brand colour: `brand-*` classes (CITECH blue), defined in `src/app/globals.css`.
- Users can pick an accent colour in Settings; the default accent is `blue`.
  The `[data-accent]` rules in `globals.css` recolour every `brand-*` class.
- Status colours (paid, correct, approved) deliberately use `green-*` so they
  keep meaning "success" whatever accent is chosen.
- Loading indicator: `src/components/common/LearningLoader.tsx` (an open book
  turning its pages), animated by the `book-loader-*` rules in `globals.css`.
