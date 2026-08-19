/**
 * Services Layer
 * - Infrastructure: Supabase, external APIs
 * - No business logic (that belongs in domains/)
 * - Returns raw data or handles mutations
 */

export * from './auth-context';
export * from './auth.service';
export * from './client';
export * from './fitness.service';
export * from './gym.service';
export * from './message.service';
export * from './nutrition.service';
export * from './profile.service';
export * from './social.service';

