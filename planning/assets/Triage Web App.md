# **Project Spec: Tax-Free Instructional Routing & A/B Test**

## **1\. Objective & Hypothesis**

Rapidly prototype and test a new instructional UI to help Planet Payments shoppers navigate departure terminals for tax-free validation. 

## **2\. Technical Architecture**

To keep iteration fast and isolated from other existing React codebases, the stack leverages your existing TypeScript prototype:

* **Framework:** SvelteKit (using @sveltejs/adapter-vercel).  
* **Hosting:** Vercel (Hobby Tier) for zero-config deployments and Edge Middleware capabilities.  
* **CMS:** Keystatic (@keystatic/core, keystatic-sveltekit). Layers a UI over the existing JSON files and commits changes directly to GitHub without requiring a database migration.  
* **Analytics & A/B Testing:** PostHog Cloud. Handles server-side feature flags, event tracking, and session replays.  
* **Utilities:** accept-language-parser (for parsing edge headers) and js-cookie (for manual language overrides).

## **3\. The UX & Routing Flow**

The user journey begins when a shopper scans a physical QR code in-store (e.g., /in-store/fr), which identifies the issuing country but not the departure location.

### **Step 1: Edge Intercept (Language & Location)**

Before the page loads, Vercel Edge Middleware intercepts the request:

1. **Language Detection:** It reads the browser's Accept-Language header (or a preferred\_lang cookie) and rewrites the URL to serve the translated SvelteKit route automatically (e.g., /en/in-store/fr).  
2. **Location Prediction:** It uses Vercel's IP Geolocation (x-vercel-ip-country) to guess the departure country and passes this to the frontend via a query parameter (e.g., ?predicted\_departure=uk).

### **Step 2: The "Smart Guess" UI**

The frontend receives the issuing country (from the QR code URL) and the predicted departure country (from the IP).

* **High Confidence (Match):** If issuing\_country \== predicted\_departure (e.g., they bought in France and their IP is in France), skip the country selection completely. Prompt directly for the terminal/airport.  
* **Low Confidence (Mismatch/Roaming):** If they differ, present a low-friction confirmation: *"Are you departing from \[Predicted Country\]?"*  
  * **Yes:** Proceed to terminal selection.  
  * **No:** Degrade gracefully to manual Country \-\> Airport \-\> Terminal dropdowns.

### **Step 3: The Experiment (Server-Side Split)**

Once the departure terminal is confirmed, the SvelteKit server (+page.server.ts) pings PostHog with the user's distinct\_id to evaluate the feature flag (maps-instruction-test) before returning the final UI.

* **Control (Variant A):** Renders the standard JSON-driven Lottie animations.  
* **Test (Variant B):** Renders the parameterized Google Maps walking directions link.

## **4\. Execution Phases**

### **Phase 1: Infrastructure & Content**

1. Swap SvelteKit to @sveltejs/adapter-vercel.  
2. Install Keystatic and configure keystatic.config.ts to map the instructions collection to your existing src/lib/data/instructions/\* directory.  
3. Deploy to Vercel and configure GitHub OAuth variables for the Keystatic admin dashboard.

### **Phase 2: Edge Middleware**

1. Install accept-language-parser.  
2. Create middleware.ts to parse the language headers and extract Vercel's @vercel/functions geolocation data.  
3. Transparently rewrite the incoming requests to include the language prefix and predicted\_departure query parameter.

### **Phase 3: SvelteKit UI & Logic**

1. Build the hybrid "Smart Guess" component that compares the issuing country against the predicted departure country to determine whether to skip the country-selection step.  
2. Build the manual override UI (dropdown for language leveraging js-cookie, and a fallback form for location).

### **Phase 4: PostHog Integration**

1. Install posthog-node for server-side flag evaluation and posthog-js for client-side event tracking.  
2. Set up the A/B test in the PostHog Cloud dashboard.  
3. Fire a custom event (e.g., instruction\_completed) when users click the final Maps link or the "Got it" button on the Lottie animation, ensuring variant\_seen is passed in the payload for statistical tracking.