# Product Constitution — تیا / Tia

## The designer UI is the product-intent authority
The current uploaded JSX/CSS implementation establishes the **تیا** brand, brand illustrations, mobile-first tone, 21 visible onboarding screens with 26 stable cursor positions, Home, History, Chat, Letters and message actions. Keep these screens and their visual system, including choices that await separate backend work. An agent must not discard them simply because the former technical MVP is smaller.

## Distinguish design authority from verified claims
Visual design cannot prove statements about medical effectiveness, institutional research affiliations, expert credentials, 6000+ reviews, therapy, data location, account deletion or voice/analysis functionality. The current UI has such claims. Before a screen is exposed in the connected tester flow: substantiate or replace factual copy while keeping its design geometry. The product is an AI tool, not a human clinician; do not imply diagnosis, prescription, medical service, guaranteed outcomes or active crisis monitoring.

## Sensitive question and privacy boundary
The current onboarding asks only for information with a clear personalization purpose. Gender, faith and neurodivergence questions were removed; therapy history is optional. Explicitly selected, allowlisted answers are stored for the user and supplied to the configured AI service for chat personalization. Product policy: these answers are not used to train models. Keep optional questions skippable, never infer traits, and do not add sensitive fields without a concrete product need and safety review.

## Release boundaries
Internal, private, synthetic tester data only. Signed revocable Dev Session is an identity selector, not authentication. Avoid real sensitive health data, analytics, external SDKs, voice/video collection, clinical metrics, real-person testing or open hosting. Backend keyword safety is not clinically validated. Claims about 'securely stored on phone' are not compatible with MSSQL server-side chat storage.

## Interaction quality
Preserve user control, accessible RTL, meaningful error states, disabled fake actions, explicit destructive confirmation and continued conversation after reload. Avoid dark patterns: a complete onboarding design does not justify forcing unneeded sensitive questions before chat. Let users navigate back/skip when a question is not necessary for the approved feature.
