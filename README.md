# LearnLynk Technical Assessment

This repository contains the solution for the LearnLynk Technical Assessment. It includes the database schema, RLS policies, a Supabase Edge Function, and a Next.js frontend page.

## Project Structure

The solution is organized into the following files:

*   **Database Schema**: `section1-schema.sql`
    *   Contains the SQL definitions for `leads`, `applications`, and `tasks` tables.
    *   Includes necessary indexes and foreign key constraints.
*   **RLS Policies**: `section2-rls-policies.sql`
    *   Implements Row-Level Security policies for `leads`.
    *   Ensures Counselors can only access their own leads or team leads, while Admins have full access.
*   **Edge Function**: `supabase/functions/create-task/index.ts`
    *   A TypeScript Edge Function to create tasks.
    *   Validates input (task type, future date) and inserts data into Supabase.
*   **Frontend Page**: `app/dashboard/today/page.tsx`
    *   A Next.js page displaying tasks due today.
    *   Includes functionality to mark tasks as complete.
*   **Stripe Implementation**: `section5-stripe-explanation.md`
    *   A written explanation of how to implement a Stripe Checkout flow.

## Getting Started

### Prerequisites

*   Node.js and npm
*   A Supabase project

### Setup Instructions

1.  **Database Setup**:
    *   Run the contents of `section1-schema.sql` in your Supabase SQL Editor.
    *   Run the contents of `section2-rls-policies.sql` in your Supabase SQL Editor.

2.  **Edge Function Deployment**:
    *   Ensure you have the Supabase CLI installed and logged in.
    *   Deploy the function:
        ```bash
        supabase functions deploy create-task
        ```

3.  **Frontend Setup**:
    *   Install dependencies:
        ```bash
        npm install
        ```
    *   Create a `.env.local` file with your Supabase credentials:
        ```env
        NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
        NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
        ```
    *   Run the development server:
        ```bash
        npm run dev
        ```

## Testing

Automated tests are included for the frontend component and the edge function logic. To run the tests:

```bash
npx vitest run
```

## Notes

*   The Edge Function uses a simple validation logic to ensure data integrity.
*   The frontend uses `@tanstack/react-query` for efficient data fetching and caching.
*   RLS policies assume the existence of `users`, `teams`, and `user_teams` tables as per the requirements.
## Screenshots
applications table
![alt text](image-2.png)
leads
![alt text](image-3.png)
tasks
![alt text](image-4.png)
sql editor
![alt text](image-5.png)
output
![alt text](image-6.png)