# SECTION 5: Stripe Checkout Implementation

## How to Implement Stripe Checkout for Application Fee

**1. Creating Checkout Session**  
When user initiates payment, call Stripe API to create a checkout session with `stripe.checkout.sessions.create()`, passing application details, amount, success/cancel URLs, and metadata including application_id.

**2. Storing Payment Request**  
Before redirecting to Stripe, insert a record in `payment_requests` table with status='pending', session_id, application_id, amount, and timestamp for tracking.

**3. Redirect to Stripe**  
Redirect user to the session URL returned by Stripe where they complete payment securely on Stripe's hosted page.

**4. Handling Stripe Webhook**  
Create an endpoint `/api/webhooks/stripe` that verifies webhook signature, listens for `checkout.session.completed` event, and extracts session_id and payment details.

**5. Updating Payment Status**  
In webhook handler, update `payment_requests` table setting status='succeeded', payment_intent_id, and paid_at timestamp using the session_id to locate the record.

**6. Updating Application Stage**  
Once payment confirmed, update the related `applications` table setting stage='payment_received' or status='active' and log this transition in an `application_timeline` table.

**7. Error Handling**  
Handle webhook failures with retries, log all events, send confirmation emails, and implement idempotency using `payment_intent_id` to prevent duplicate processing.

**8. Security Considerations**  
Always verify webhook signatures using `stripe.webhooks.constructEvent()`, never trust client-side payment confirmations, and use environment variables for Stripe keys (separate test/live keys).