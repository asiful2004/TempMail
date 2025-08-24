# Overview

This is a temporary email service application called "TempMail" that provides users with disposable email addresses. The application follows a freemium model with both free and premium tiers. Free users can generate temporary emails that last 10 minutes (extendable through ads), while premium users get enhanced features like custom email addresses, longer durations, and multiple active emails.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **State Management**: TanStack Query for server state, React Context for theme and authentication
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation

## Backend Architecture
- **Runtime**: Node.js with Express.js server
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Authentication**: JWT-based authentication with bcrypt for password hashing
- **Session Management**: Built-in rate limiting and session tracking
- **API Design**: RESTful endpoints with consistent error handling

## Data Storage
- **Primary Database**: PostgreSQL hosted on Neon (serverless)
- **ORM**: Drizzle with migration support
- **Schema Design**: Separate tables for users, temporary emails, received emails, payments, ad views, and rate limits
- **Connection Pooling**: Neon serverless connection pooling for efficient database access

## Authentication & Authorization
- **Authentication Method**: JWT tokens stored in localStorage
- **Password Security**: bcrypt hashing with salt rounds
- **Rate Limiting**: IP-based rate limiting for free users (5 emails per hour)
- **Session Management**: Optional session restoration for returning users

## Email Management System
- **Free Tier**: Single temporary email with 10-minute base duration
- **Extension Mechanism**: Ad-watching extends duration by 10 minutes (max 30 minutes)
- **Premium Tier**: Custom email addresses, 24-72 hour duration, up to 5 active emails
- **Cleanup**: Automatic cleanup of expired emails

## User Interface Features
- **Theme Support**: Light/dark mode toggle with system preference detection
- **Responsive Design**: Mobile-first approach with Tailwind breakpoints
- **Real-time Updates**: Automatic polling for new emails and status updates
- **Progress Tracking**: Visual indicators for email expiration and usage stats

# External Dependencies

- **Database Provider**: Neon (serverless PostgreSQL)
- **Payment Gateway**: UddoktaPay integration for premium subscriptions
- **UI Framework**: Radix UI for accessible component primitives
- **Validation**: Zod for schema validation and type safety
- **Development Tools**: Replit-specific plugins for development environment
- **Mail Server**: Planned integration with Dockerized mail server (Mailcow/Mailu)
- **Hosting**: Designed for VPS deployment with Docker and Cloudflare
- **Ad System**: Placeholder implementation for future AdSense integration