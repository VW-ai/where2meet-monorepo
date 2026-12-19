/**
 * User API Client Facade
 * This is the ONLY way user-related code should access backend user APIs.
 * Components must use userClient, not @/lib/api/users directly.
 */

import { usersApi } from '@/lib/api/users';

export const userClient = {
  getProfile: usersApi.getProfile,
  updateProfile: usersApi.updateProfile,
  getEvents: usersApi.getEvents,
  claimEvent: usersApi.claimEvent,
  getIdentities: usersApi.getIdentities,
  unlinkIdentity: usersApi.unlinkIdentity,
};
