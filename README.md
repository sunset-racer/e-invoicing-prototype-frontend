## ASP Invoicing Prototype - Frontend

This is the frontend user interface for the ASP (Accredited Service Provider) Invoicing System. It provides a modern, responsive dashboard for businesses to draft invoices, calculate taxes in real-time, and submit documents to the ASP Backend for government validation.

Built with Next.js 16, TypeScript, Tailwind CSS, TanStack Query.

### Features

- Dashboard View: Real-time monitoring of invoice statuses (Draft, Signed, Failed) with live polling.

- Invoice Creation: Dynamic form with automatic calculations for Subtotal, Tax (VAT), and Total.

- Validation Workflow: One-click "Validate" button that triggers the backend simulation and handles success/error toasts.

- Two-Tier Downloads:

  - Draft JSON: Download raw payload for testing.

  - Signed JSON: Download final cleared invoice containing the government Clearance ID.

- Immutable Receipts: Successfully signed invoices lock into a "Read-Only" receipt mode to prevent tampering.

- Robust State Management: Powered by TanStack Query for caching, optimistic updates, and auto-refetching.

### Tech Stack
- Framework: Next.js 16

- Language: TypeScript

- Styling: Tailwind CSS

- State/Data Fetching: TanStack Query

- Icons: Lucide React

### Setup & Installation

- Clone the Repository using `git clone`

- Install Dependencies using `pnpm install`

- Environment Configuration:

- Create a .env.local file in the root directory to point to your backend.

- For Local Development:
`NEXT_PUBLIC_API_URL = "Replace with your localhost (quotes excluded)"`

- Run the Development Server using
`pnpm dev`