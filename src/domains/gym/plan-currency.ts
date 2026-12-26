// New plans only. Existing plans without currency metadata were stored in dollars.
export const PLAN_CURRENCIES = ['₹', '$', '€', '£', 'A$', 'C$'] as const;
export const DEFAULT_PLAN_CURRENCY: string = PLAN_CURRENCIES[0];
