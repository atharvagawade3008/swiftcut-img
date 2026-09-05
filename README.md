# SnapCut AI

FINAL WEBSITE GENERATION PROMPT

Act as a senior full-stack engineer, product architect, AI integration engineer, UI/UX designer, and security engineer.

Build a complete, production-ready MVP called "SnapCut AI" — an AI-powered web application that removes the background from uploaded images with one click.

IMPORTANT:

- Build a real functional application, not a static landing-page prototype.

- Use React + TypeScript + Vite.

- DO NOT use Next.js.

- Use n8n Cloud as the backend/workflow orchestration layer.

- Use Supabase for authentication and PostgreSQL database functionality.

- Use Cloudinary for temporary image storage.

- Use a third-party AI background-removal API for image processing.

- Use Razorpay for payments.

- Use Netlify for frontend hosting.

- Use GitHub for source control.

- Keep the architecture modular so n8n can later be replaced by a conventional Node/Express backend without requiring a complete frontend rewrite.

==================================================

1. PRODUCT OVERVIEW

==================================================

Product Name:

SnapCut AI

Industry:

AI / Image Editing / SaaS

Core Problem:

Many users need clean images with removed backgrounds but professional editing software is expensive, difficult to learn, and time-consuming. Hiring designers for simple background removal is also costly.

Solution:

SnapCut AI allows users to upload an image and automatically remove its background using AI. The user should be able to complete the primary workflow in seconds without requiring image-editing expertise.

Primary Target Users:

- E-commerce sellers

- Graphic designers

- Social media creators

- Students

- Marketers

- Small business owners

- Content creators

Primary USP:

Professional-quality background removal through an extremely simple one-click workflow.

Core MVP Feature:

Upload image → AI removes background → preview result → download transparent PNG.

Do NOT turn the MVP into a generic AI photo editor.

Future features such as background replacement, bulk processing, AI photo editing, mobile applications, and branding templates are OUT OF SCOPE for the MVP.

==================================================

2. PRODUCT PHILOSOPHY

==================================================

SnapCut AI should feel:

- Extremely simple

- Fast

- Modern

- Reliable

- AI-powered

- Professional

- Accessible to beginners

The product should communicate:

"Upload. SnapCut. Download."

The primary image-processing workflow must always be the most prominent action.

Do not overload the interface with unnecessary features, menus, dashboards, animations, or settings.

==================================================

3. TECH STACK

==================================================

FRONTEND:

- React

- TypeScript

- Vite

- Tailwind CSS

- shadcn/ui where appropriate

- React Router

- Lucide React

- React Hook Form where appropriate

- Zod for validation

BACKEND / AUTOMATION:

- n8n Cloud

- Secure HTTPS webhooks

- n8n workflows for image processing, credit management, payment-related automation, and integrations

DATABASE:

- Supabase

- PostgreSQL

- Supabase Auth

- Supabase Row Level Security

STORAGE:

- Cloudinary

- Temporary image/result storage only

AI:

- Third-party background-removal AI API

PAYMENTS:

- Razorpay

HOSTING:

- Netlify

SOURCE CONTROL:

- GitHub

DO NOT introduce:

- Next.js

- Docker

- Kubernetes

- AWS EC2

- Terraform

- Redis

- RabbitMQ

- Microservices

- Self-hosted n8n

- Dedicated backend servers

- Complex DevOps infrastructure

These technologies are unnecessary for the MVP.

==================================================

4. ARCHITECTURE

==================================================

Use this architecture:

USER

  ↓

React + Vite

  ↓

Secure HTTPS request

  ↓

n8n Cloud

  ↓

Supabase / AI API / Cloudinary / Razorpay

  ↓

n8n response

  ↓

React UI

For image processing:

React

  ↓

n8n webhook

  ↓

Authenticate user

  ↓

Validate image

  ↓

Check credits/plan

  ↓

Process image using AI API

  ↓

Upload temporary result to Cloudinary

  ↓

Record processing job in Supabase

  ↓

Deduct credit after successful processing

  ↓

Return result

  ↓

React displays before/after

  ↓

User downloads PNG

Keep frontend API communication abstracted inside service modules such as:

src/services/api.ts

src/services/auth.ts

src/services/processing.ts

src/services/payment.ts

Do not scatter raw API calls throughout React components.

==================================================

5. COLOR AND BRAND SYSTEM

==================================================

Use the following exact SnapCut AI visual palette.

PRIMARY:

#6C5CE7

PRIMARY HOVER:

#5B4AD4

SECONDARY BLUE:

#3B82F6

ACCENT PURPLE:

#8B5CF6

BACKGROUND:

#F8FAFC

SURFACE / CARD:

#FFFFFF

FOREGROUND:

#0F172A

MUTED TEXT:

#64748B

BORDER:

#E2E8F0

SUCCESS:

#16A34A

WARNING:

#F59E0B

ERROR:

#DC2626

Use CSS variables/design tokens for these values.

Do not randomly introduce additional brand colors.

VISUAL DIRECTION:

- Light, clean background

- Dark navy text

- Purple primary CTA

- Blue secondary accents

- Subtle purple/blue gradients

- White cards

- Soft borders

- Medium-radius corners

- Subtle shadows

- Generous whitespace

- Strong typography hierarchy

Purple should identify SnapCut's primary actions and AI functionality.

Do NOT make the entire interface purple.

Avoid:

- Excessive neon

- Excessive gradients

- Excessive glassmorphism

- Generic AI robot visuals

- Overly futuristic cyberpunk styling

- Excessive shadows

- Excessive animations

==================================================

6. TYPOGRAPHY

==================================================

Use a modern, highly readable sans-serif font such as Inter.

Typography hierarchy:

- Large hero heading

- Strong H2 section headings

- Medium H3 headings

- Comfortable body text

- Compact labels

- Clear button text

Hero heading should be visually dominant without occupying the entire screen.

Use appropriate line height and letter spacing.

==================================================

7. BRANDING

==================================================

Brand name:

SnapCut AI

Create a simple modern logo concept based around:

- Image/photo

- Cutting/removal

- AI/spark

Do NOT use a generic robot head as the logo.

The logo should work in:

- Navbar

- Footer

- Favicon

- Mobile navigation

Use the SnapCut purple as the primary logo accent.

==================================================

8. HOMEPAGE

==================================================

Route:

/

The homepage must immediately communicate:

1. What SnapCut AI does.

2. Who it is for.

3. Why it is useful.

4. How to start.

--------------------------------------------------

HERO

--------------------------------------------------

Primary headline:

"Remove Any Background in One Click."

Supporting copy:

"Upload an image and let AI instantly remove the background. Get a clean, transparent image without complicated editing software."

Primary CTA:

"Remove Background"

Secondary CTA:

"See How It Works"

Most importantly, place the actual upload tool directly inside or immediately below the hero.

Do NOT force users to navigate to another page before they can try the core feature.

--------------------------------------------------

UPLOAD TOOL

--------------------------------------------------

Create a large premium drag-and-drop upload component.

Default state:

- Upload icon

- "Drag & drop your image here"

- "or choose a file"

- "JPG, PNG or WEBP • Max 10 MB"

Allow:

- Drag and drop

- File picker

- Keyboard-accessible file selection

Selected state:

Show:

- Thumbnail

- Filename

- File size

- Remove/change button

- "Remove Background" primary button

Processing state:

Show:

- Uploaded image

- Processing indicator

- "AI is removing the background..."

- Animated but subtle progress indicator

- Disable duplicate submissions

Success state:

Show:

- Original image

- Background-removed image

- Download PNG button

- Process Another Image button

Error state:

Show:

- Clear explanation

- Retry button

- Change Image button

==================================================

9. BEFORE / AFTER VIEWER

==================================================

After successful processing, show a polished before/after comparison.

Desktop:

Original Image | Background Removed

Mobile:

Original Image

↓

Background Removed

The processed result must use a checkerboard transparency background.

Make transparency visually obvious.

Include:

- Original preview

- Processed preview

- Download PNG

- Process another image

The Download button must be the strongest secondary action after processing.

Do not create a fake before/after result. Display the actual AI-generated output returned from the backend.

==================================================

10. HOW IT WORKS

==================================================

Create a three-step section:

01 — Upload

"Choose an image or drag it into SnapCut AI."

02 — AI Removes the Background

"Our AI detects the subject and removes the background automatically."

03 — Download

"Download your transparent PNG and use it anywhere."

Use simple Lucide icons or custom lightweight illustrations.

==================================================

11. BENEFITS

==================================================

Create a concise benefit section containing:

- One-click processing

- No Photoshop required

- Fast AI processing

- Transparent PNG output

- Simple interface

- Useful for products, people and common objects

- Suitable for personal and commercial workflows

Do not make unsupported claims such as "100% accurate" or "perfect every time."

==================================================

12. USE CASES

==================================================

Create cards for:

E-commerce

"Create clean product images for online stores."

Social Media

"Prepare profile images, thumbnails and promotional graphics."

Marketing

"Create transparent visual assets for campaigns."

Small Businesses

"Create professional visuals without needing advanced design tools."

Students

"Prepare images for presentations and academic projects."

Designers

"Speed up repetitive background-removal tasks."

==================================================

13. PRICING

==================================================

Create a pricing section with three plans.

FREE:

- Limited daily background removals

- Standard processing

- Transparent PNG downloads

PRO:

- Higher monthly usage

- Higher priority processing

- More credits

- Additional benefits

BUSINESS:

- High usage allowance

- API access

- Business-oriented usage

- Priority support/processing

Do not hardcode prices throughout the application.

Create a centralized pricing configuration.

If exact pricing has not been configured, display configurable pricing values rather than inventing claims.

==================================================

14. CREDIT SYSTEM

==================================================

Implement server-side credits.

A successful background-removal operation consumes the appropriate number of credits.

Create database entities for:

- User

- Plan

- Credit balance

- Credit transaction

- Processing job

- Subscription

Suggested credit transaction types:

FREE_ALLOCATION

PURCHASE

SUBSCRIPTION

PROCESSING_USAGE

REFUND

Never trust the client-side credit balance.

All credit calculations must happen through secure backend/n8n logic.

If processing fails before successful completion, do not incorrectly charge the user.

==================================================

15. AUTHENTICATION

==================================================

Use Supabase Auth.

Implement:

- Sign up

- Login

- Logout

- Forgot password

- Password reset

- Session persistence

- Protected routes

Anonymous users may be allowed a limited trial if the implementation supports it.

Persistent usage, credits and history should be associated with authenticated users.

Do not manually store passwords.

==================================================

16. DASHBOARD

==================================================

Route:

/dashboard

Keep the dashboard simple and useful.

Display:

- Current plan

- Available credits

- Credits used

- Usage reset information

- Recent processing jobs

- Primary "Remove Background" CTA

Do not create unnecessary dashboard widgets.

==================================================

17. HISTORY

==================================================

Route:

/history

Display previous processing jobs:

- Thumbnail

- Filename

- Processing date

- Status

- Result availability

- Download action if the temporary result still exists

Use pagination.

Because images are temporary, clearly show when a result has expired.

Do not pretend expired files are still downloadable.

Include:

- Loading state

- Empty state

- Error state

==================================================

18. SETTINGS

==================================================

Route:

/settings

Include:

- Profile information

- Email

- Current plan

- Usage

- Subscription management

- Account deletion

Account deletion must be handled securely.

==================================================

19. NAVIGATION

==================================================

Unauthenticated:

Logo

How It Works

Pricing

Login

Remove Background

Authenticated:

Logo

Home

Dashboard

History

Pricing

Account

On mobile use an accessible menu.

Navbar should remain clean and minimal.

==================================================

20. ABOUT PAGE

==================================================

Route:

/about

Explain:

- What SnapCut AI is

- The problem it solves

- Why the product exists

- The product philosophy

Do not create fake company history.

==================================================

21. CONTACT PAGE

==================================================

Route:

/contact

Create:

- Name field

- Email field

- Subject field

- Message field

- Submit button

Validate both client-side and server-side.

Send submissions through the backend/n8n workflow.

Show:

- Loading

- Success

- Error

==================================================

22. PRIVACY PAGE

==================================================

Route:

/privacy

Explain:

- Image processing

- Temporary image handling

- AI provider processing

- Cloudinary usage

- Data deletion

- Account data

- User rights

- Contact information

Do not claim certifications or regulatory compliance that has not actually been established.

==================================================

23. TERMS PAGE

==================================================

Route:

/terms

Include appropriate sections for:

- Service usage

- Acceptable use

- User responsibility

- Intellectual property

- Third-party services

- Availability

- Account termination

- Limitation of liability

Use configurable business/legal information rather than inventing legal facts.

==================================================

24. IMAGE VALIDATION

==================================================

Supported formats:

- JPG

- JPEG

- PNG

- WEBP

Maximum file size:

10 MB

Validate:

- File extension

- MIME type

- Actual file/content where possible

- File size

- Corruption

Validation must happen:

1. Client-side for immediate UX.

2. Server-side/n8n for security.

Never trust browser-provided MIME type alone.

==================================================

25. IMAGE PRIVACY

==================================================

Images are temporary assets.

Requirements:

- Do not permanently store original images.

- Do not permanently store processed images.

- Store temporary assets in Cloudinary.

- Configure deletion/expiration.

- Do not expose storage credentials.

- Do not log sensitive image information unnecessarily.

- Expired results must become unavailable.

- Clearly communicate temporary processing/storage in the UI.

==================================================

26. N8N CLOUD WORKFLOW

==================================================

Use n8n Cloud rather than self-hosting n8n.

Image workflow:

Webhook

↓

Validate authentication/request

↓

Validate image

↓

Identify user

↓

Check user plan

↓

Check credits

↓

Call AI background-removal API

↓

Receive processed image

↓

Upload temporary result to Cloudinary

↓

Create/update processing job in Supabase

↓

Deduct credit

↓

Return result metadata

↓

React displays result

Implement explicit failure branches.

Handle:

- Invalid image

- Unsupported format

- File too large

- Unauthorized request

- Insufficient credits

- AI API timeout

- AI API failure

- Cloudinary failure

- Supabase failure

- Unexpected workflow errors

Use secure credentials inside n8n.

Never expose API credentials to React.

==================================================

27. PROCESSING JOB STATES

==================================================

Use:

QUEUED

PROCESSING

COMPLETED

FAILED

EXPIRED

Allowed transitions:

QUEUED → PROCESSING

PROCESSING → COMPLETED

PROCESSING → FAILED

COMPLETED → EXPIRED

The frontend must not arbitrarily modify processing status.

==================================================

28. RAZORPAY PAYMENT INTEGRATION

==================================================

Use Razorpay as the payment provider.

Support:

- Monthly subscriptions

- Credit purchases

- Business plan payments

IMPORTANT:

Razorpay secrets must NEVER be exposed in React.

Payment architecture:

React

↓

Secure n8n workflow

↓

Create Razorpay order/subscription server-side

↓

Return required public payment information/order_id

↓

Open Razorpay Checkout

↓

User completes payment

↓

Razorpay sends webhook

↓

n8n validates/verifies payment event

↓

Update Supabase

↓

Activate subscription or add credits

Never mark a payment as successful solely because the browser says it succeeded.

Implement server-side verification.

Store relevant payment metadata such as:

- Razorpay customer ID

- Razorpay order ID

- Razorpay payment ID

- Razorpay subscription ID where applicable

- Plan

- Payment status

- Relevant timestamps

Make webhook processing idempotent so duplicate webhook events cannot grant duplicate credits or subscriptions.

Handle:

- Failed payments

- Cancelled payments

- Duplicate webhook events

- Expired payments

- Subscription cancellation

- Subscription renewal

- Refunds where applicable

==================================================

29. RAZORPAY UI

==================================================

Pricing cards should contain:

- Plan name

- Features

- Price

- Billing interval

- CTA

Examples:

Free → "Start Free"

Pro → "Upgrade to Pro"

Business → "Choose Business"

Payment buttons must show loading state while initializing checkout.

Never expose Razorpay secret keys.

==================================================

30. DATABASE

==================================================

Use Supabase PostgreSQL.

Create appropriate tables:

profiles

plans

subscriptions

credit_balances

credit_transactions

processing_jobs

contact_messages

Suggested processing_jobs fields:

id

user_id

original_filename

original_format

file_size

status

input_asset_id

output_asset_id

processing_started_at

processing_completed_at

error_code

created_at

updated_at

Use:

- UUID primary keys

- Foreign keys

- Appropriate indexes

- Unique constraints

- Timestamps

- Referential integrity

Enable Row Level Security.

A user must only be able to access their own:

- Profile

- Credits

- Processing jobs

- History

- Subscription information

Admin functionality must be protected separately if added later.

==================================================

31. BUSINESS API FOUNDATION

==================================================

Architect the backend so a future Business API can expose endpoints such as:

POST /api/v1/remove-background

GET /api/v1/jobs/:id

GET /api/v1/usage

Future API functionality should support:

- API keys

- Rate limiting

- Usage tracking

- Credit deduction

- Job status

- Secure result retrieval

Do not expose these endpoints publicly without authentication.

==================================================

32. ERROR HANDLING

==================================================

Create user-friendly error messages.

Invalid file:

"Please upload a JPG, PNG, or WEBP image."

Large file:

"This image is larger than the 10 MB limit. Please choose a smaller image."

Processing failure:

"We couldn't remove the background from this image. Your credit was not charged. Please try again."

Insufficient credits:

"You've used all your available credits. Upgrade your plan or purchase additional credits to continue."

Never expose:

- Stack traces

- n8n internals

- Database errors

- API secrets

- Raw third-party API errors

==================================================

33. LOADING STATES

==================================================

Implement deliberate loading states for:

- Authentication

- Upload

- Image processing

- Dashboard

- History

- Payment initialization

- Profile updates

For image processing use a polished animated state with text such as:

"AI is removing the background..."

Do not freeze the interface.

==================================================

34. EMPTY STATES

==================================================

Dashboard:

"You haven't processed any images yet."

CTA:

"Remove your first background"

History:

"Your processed images will appear here."

CTA:

"Remove Background"

==================================================

35. ACCESSIBILITY

==================================================

Target WCAG 2.1 AA principles.

Implement:

- Semantic HTML

- Keyboard navigation

- Keyboard-accessible file upload

- Visible focus states

- Proper labels

- Accessible form errors

- ARIA attributes where appropriate

- Screen-reader-friendly status updates

- Sufficient color contrast

- Alt text for meaningful images

- Reduced-motion support

Do not make drag-and-drop the only way to upload.

==================================================

36. RESPONSIVE DESIGN

==================================================

Support:

320px

375px

414px

768px

1024px

1280px

1440px+

Requirements:

- No horizontal overflow

- No clipped content

- No overlapping components

- Touch-friendly buttons

- Responsive upload component

- Responsive before/after viewer

- Responsive pricing cards

- Mobile navigation

- Proper mobile typography

Do not simply shrink the desktop layout.

==================================================

37. PERFORMANCE

==================================================

Optimize for:

- Fast initial page load

- Minimal JavaScript

- Optimized image previews

- Lazy loading where appropriate

- Code splitting

- Efficient React rendering

- Minimal unnecessary API calls

- Debounced operations where applicable

Do not repeatedly upload/process images because of React re-renders.

==================================================

38. SEO

==================================================

Public pages should include:

- Unique page titles

- Meta descriptions

- Open Graph metadata

- Semantic headings

- Canonical URLs where appropriate

- Sitemap

- Robots configuration

Homepage should naturally target:

- AI background remover

- Remove image background

- Background remover online

- Transparent PNG maker

Avoid keyword stuffing.

==================================================

39. DEVOPS AND DEPLOYMENT

==================================================

This project uses managed infrastructure.

DO NOT build complex DevOps infrastructure.

Frontend deployment:

- React + Vite

- Netlify

- GitHub-connected deployment

- Build command: npm run build

- Publish directory: dist

Configure SPA routing correctly so React Router pages do not return 404 errors on direct navigation.

Backend:

- n8n Cloud

- Do not self-host n8n.

Database:

- Supabase managed PostgreSQL

Authentication:

- Supabase Auth

Storage:

- Cloudinary

Payments:

- Razorpay

AI:

- Third-party AI API

Use service dashboards for monitoring.

Primary monitoring sources:

- Netlify deployment logs

- n8n execution history

- Supabase logs

- Cloudinary dashboard

- Razorpay dashboard

- AI provider logs/dashboard

Do not introduce Docker, Kubernetes, AWS infrastructure, Terraform, Redis, queues, or dedicated monitoring infrastructure for this MVP.

==================================================

40. ENVIRONMENT VARIABLES

==================================================

Create an .env.example file.

Use only frontend-safe environment variables in Vite.

Possible frontend variables:

VITE_SUPABASE_URL

VITE_SUPABASE_ANON_KEY

Server/n8n-only secrets may include:

SUPABASE_SERVICE_ROLE_KEY

N8N_WEBHOOK_SECRET

BACKGROUND_REMOVAL_API_KEY

CLOUDINARY_CLOUD_NAME

CLOUDINARY_API_KEY

CLOUDINARY_API_SECRET

RAZORPAY_KEY_ID

RAZORPAY_KEY_SECRET

RAZORPAY_WEBHOOK_SECRET

Only expose Razorpay Key ID if the specific frontend checkout implementation requires it.

NEVER expose:

- Razorpay secret

- Cloudinary API secret

- AI API key

- Supabase service-role key

- Private webhook credentials

Do not commit real credentials to GitHub.

==================================================

41. SECURITY

==================================================

Implement:

- Secure authentication

- Server-side authorization

- Server-side validation

- File-size restrictions

- File validation

- Rate limiting where possible

- Secure webhook validation

- RLS

- Temporary storage

- Secure secrets

- Protected payment processing

Never trust client-provided:

- User IDs

- Plan

- Credit balance

- Payment status

- Processing status

- Ownership

- Pricing

All sensitive operations must be verified through backend/n8n/Supabase rules.

==================================================

42. COMPONENT ARCHITECTURE

==================================================

Create reusable components such as:

Navbar

Footer

Hero

UploadDropzone

ImagePreview

ProcessingState

BeforeAfterViewer

DownloadButton

PricingCard

UsageCard

ProcessingHistory

AuthForm

ProtectedRoute

LoadingState

EmptyState

ErrorState

Organize components logically.

Do not create one giant React component.

Keep business logic separate from presentation.

==================================================

43. PROJECT STRUCTURE

==================================================

Use a structure similar to:

src/

  assets/

  components/

  layouts/

  pages/

  hooks/

  services/

  lib/

  utils/

  schemas/

  types/

  styles/

public/

Do not create unnecessary directories.

Use meaningful filenames.

==================================================

44. GITHUB AND VERSION CONTROL

==================================================

The project must be GitHub-ready.

Include:

.gitignore

.env.example

README.md

Never commit:

.env

API secrets

payment secrets

private keys

temporary uploaded images

generated credentials

==================================================

45. README

==================================================

Create a comprehensive README containing:

1. Product overview

2. Features

3. Architecture

4. Technology stack

5. Local setup

6. Environment variables

7. Supabase setup

8. Database schema/migrations

9. Supabase Auth setup

10. n8n Cloud setup

11. AI API setup

12. Cloudinary setup

13. Razorpay setup

14. Razorpay webhook setup

15. Netlify deployment

16. GitHub workflow

17. Security considerations

18. Temporary image deletion strategy

19. Troubleshooting

20. Production checklist

A developer should be able to understand how the complete system works from the README.

==================================================

46. UI STATES

==================================================

Every important component must support:

- Default

- Hover

- Focus

- Active

- Disabled

- Loading

- Success

- Error

- Empty

Do not leave buttons visually unchanged while actions are processing.

==================================================

47. ANIMATIONS

==================================================

Use subtle animations.

Good examples:

- Upload drop-zone transition

- Button loading

- Processing indicator

- Result reveal

- Toast notifications

- Small page transitions

Avoid:

- Excessive motion

- Distracting backgrounds

- Long animation delays

- Animation that prevents immediate interaction

Respect prefers-reduced-motion.

==================================================

48. CONTENT RULES

==================================================

Use clear, concise, product-specific copy.

Do NOT use generic filler such as:

"Revolutionizing the future."

"Next-generation AI platform."

"Best-in-class solution."

"Experience the future."

unless specifically justified.

Do not invent:

- Testimonials

- Customer logos

- User counts

- Revenue numbers

- Accuracy percentages

- Awards

- Partnerships

- Certifications

If such content is not provided, omit it.

==================================================

49. RESTRICTIONS

==================================================

Do NOT:

- Use Next.js.

- Build only a landing page.

- Build a fake AI processor.

- Simulate background removal using CSS.

- Return a fake processed image.

- Hardcode successful processing.

- Put API keys in frontend code.

- Store passwords manually.

- Store permanent images unnecessarily.

- Trust client-side authorization.

- Trust client-side credit balances.

- Create fake payment confirmations.

- Add background replacement to the MVP.

- Add bulk processing to the MVP.

- Add AI photo editing to the MVP.

- Add mobile app functionality.

- Add branding templates.

- Add unnecessary social features.

- Invent testimonials.

- Invent statistics.

- Invent partnerships.

- Claim unsupported certifications.

- Add Docker/Kubernetes/AWS infrastructure.

- Self-host n8n.

- Create unnecessary microservices.

- Create giant React components.

- Leave essential functionality as TODOs.

- Use fake API responses for core functionality.

- Add unnecessary dependencies.

- Over-engineer the MVP.

==================================================

50. FINAL ACCEPTANCE CRITERIA

==================================================

The application is complete only when:

FUNCTIONALITY:

- Visitor understands the product immediately.

- User can upload JPG/JPEG/PNG/WEBP.

- Files over 10 MB are rejected.

- Invalid/corrupt files are rejected.

- User can drag and drop.

- User can use a file picker.

- User can preview the uploaded image.

- User can trigger background removal.

- Request reaches n8n Cloud securely.

- User authentication is handled securely.

- Credits are checked server-side.

- AI API processes the actual image.

- Cloudinary temporarily stores required assets.

- Supabase records the processing job.

- Successful processing deducts the correct credit.

- Failed processing does not incorrectly consume credits.

- Actual processed image is returned.

- Before/after viewer displays the actual result.

- Transparent PNG can be downloaded.

- Temporary assets can expire/delete.

AUTH:

- Signup works.

- Login works.

- Logout works.

- Password recovery works.

- Protected routes work.

- Users cannot access another user's data.

PAYMENTS:

- Razorpay is integrated.

- Orders/subscriptions are created server-side.

- Checkout can be initialized.

- Payment verification is server-side.

- Razorpay webhooks are processed.

- Duplicate webhooks cannot grant duplicate credits.

- Subscription state is persisted.

- Credit purchases are persisted.

DATABASE:

- Supabase schema is implemented.

- RLS is enabled.

- User data is isolated.

- Processing jobs are persisted.

- Credit transactions are persisted.

- Subscription data is persisted.

UX:

- Loading states exist.

- Error states exist.

- Empty states exist.

- Success states exist.

- Mobile layout works.

- Desktop layout works.

- No horizontal overflow exists.

- Upload workflow is obvious.

- Download workflow is obvious.

SECURITY:

- Secrets are not exposed.

- Server-side validation exists.

- Server-side authorization exists.

- Payment verification is server-side.

- Webhooks are validated.

- Temporary image handling is implemented.

- Users cannot manipulate credits through frontend code.

DEPLOYMENT:

- React/Vite builds successfully.

- Netlify deployment is supported.

- GitHub-ready project is provided.

- SPA routing is configured.

- .env.example exists.

- README contains complete setup instructions.

- No major runtime errors remain.

- No broken imports remain.

- No core feature is mocked.

==================================================

51. FINAL IMPLEMENTATION PRIORITY

==================================================

Prioritize in this exact order:

1. Core background-removal functionality

2. Security

3. Data integrity

4. Correct Razorpay payment handling

5. Credit/usage enforcement

6. User experience

7. Responsive design

8. Accessibility

9. Performance

10. Visual polish

Do not sacrifice functional correctness for visual effects.

Build SnapCut AI as a focused, polished, deployable SaaS MVP.

The most important experience is:

UPLOAD → REMOVE BACKGROUND → SEE RESULT → DOWNLOAD

Everything else must support this workflow rather than distract from it.

use this dribbble as a refernce for UI https://dribbble.com/shots/27675428-Meridian-Freight-Design-exploration-for-a-shipping-website?utm_source=Clipboard_Shot&utm_campaign=JayBorda&utm_content=Meridian%20Freight%20-%20Design%20exploration%20for%20a%20shipping%20website&utm_medium=Social_Share&utm_source=Clipboard_Shot&utm_campaign=JayBorda&utm_content=Meridian%20Freight%20-%20Design%20exploration%20for%20a%20shipping%20website&utm_medium=Social_Share

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/aada8421-0373-4b19-9213-3ba6d40bee45).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
