# Privacy copy and phone entry — current Tia onboarding

- The onboarding privacy page and Settings conversation-sharing toggle have been removed.
  The previous preference endpoint stored only a UI preference and did not share chat
  content; the frontend and local preview no longer call or mock it.
- The final Ready screen explains the actual onboarding-data path: selected, allowlisted
  answers are stored for the account and relevant information is supplied to the configured
  AI service for conversation personalization. Product policy is that these answers are
  not used to train models. This statement does not mean data is never stored or processed.
- Do not add a new privacy consent toggle unless it controls a real, documented data flow.
  Keep any future privacy notice accurate about storage, AI processing, retention, and
  third-party providers.
- Phone-shaped entry accepts 11 digits beginning `09` (Persian/Arabic digits normalized),
  with no narrow `0900000` restriction. This is not number ownership verification; local
  test identifiers must not be personal phone numbers.
- Check-in introduction remains in onboarding, but notification permission, scheduling,
  and user controls must be completed and tested before launch.
