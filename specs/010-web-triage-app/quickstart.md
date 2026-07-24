# Quickstart Validation Guide: Web Triage App — Phase 1

**Feature**: 010-web-triage-app | **Date**: 2026-07-16

## Prerequisites

- Node.js 20+
- pnpm 9+
- Repository cloned and dependencies installed: `pnpm install` from repo root

## Setup

```bash
# From repository root
cd packages/triage-web
pnpm dev
# App runs at http://localhost:5173 (default SvelteKit port)
```

## Validation Scenarios

### 1. Valid Country Code — Welcome Screen

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/es`
2. Verify the welcome screen renders with:
   - "Shopper Portal from Planet" logo in header
   - Heading: "Get ready to complete your Tax Free refund" (or translated equivalent)
   - Subtitle: "Just 3 quick steps..."
   - Three benefit items with icons
   - "Start" CTA button

**Expected**: Page loads successfully, all text is in the detected browser language (or English fallback).

### 2. Invalid Country Code — Error Screen

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/us`
2. Verify an error screen renders with:
   - "This link is invalid" heading (in detected language)
   - Guidance to contact the retailer

**Expected**: Branded error page (not SvelteKit default error), 200 status.

### 3. Case-Insensitive Country Code

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/ES`
2. Verify the welcome screen renders identically to `/form-scan/es`

**Expected**: Country code normalized to lowercase, welcome screen shown.

### 4. Language Auto-Detection

**Steps**:
1. In browser settings, set preferred language to French (`fr`)
2. Navigate to `http://localhost:5173/form-scan/de`
3. Verify all UI text is in French

**Expected**: Heading, subtitle, steps, CTA, and error messages all render in French.

### 5. Language Fallback to English

**Steps**:
1. In browser settings, set preferred language to Japanese (`ja`) — unsupported in Phase 1
2. Navigate to `http://localhost:5173/form-scan/it`
3. Verify all UI text is in English

**Expected**: English is used when no supported language is found in browser preferences.

### 6. Manual Language Selection

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/es`
2. Tap the language button in the header
3. Verify a bottom sheet opens listing all 7 supported languages with native names
4. Select "Español"
5. Verify all UI text immediately updates to Spanish
6. Verify the currently selected language has a visual indicator

**Expected**: Immediate re-render in selected language, no page reload.

### 7. Language Persistence Across Reloads

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/es`
2. Select "Deutsch" from the language sheet
3. Reload the page (Cmd+R / F5)
4. Verify the app loads in German

**Expected**: Language selection persists via localStorage.

### 8. RTL Support (Arabic)

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/es`
2. Select "العربية" from the language sheet
3. Verify the page direction changes to RTL
4. Verify the `<html>` element has `dir="rtl"` and `lang="ar"`

**Expected**: Layout mirrors for RTL, text aligns right.

### 9. Accessibility Check

**Steps**:
1. Navigate to `http://localhost:5173/form-scan/es`
2. Open browser DevTools → run Lighthouse accessibility audit
3. Verify score ≥ 90 (AA compliance)
4. Tab through all interactive elements — verify focus order is logical
5. Open language sheet → verify focus is trapped inside → press Escape → verify it closes

**Expected**: No critical accessibility violations, keyboard navigation works.

## Test Commands

```bash
# Run all unit and component tests
cd packages/triage-web
pnpm test

# Run tests in watch mode during development
pnpm test:watch
```

## Build & Deploy Verification

```bash
# Verify production build succeeds
cd packages/triage-web
pnpm build

# Preview production build locally
pnpm preview
# Navigate to http://localhost:4173/form-scan/es
```

**Vercel deployment**: Push to a branch → verify Vercel preview deployment URL resolves `/form-scan/es` correctly.
