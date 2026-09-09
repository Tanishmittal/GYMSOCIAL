import AsyncStorage from '@react-native-async-storage/async-storage';
import { GymFormData } from '@/types';

export interface GymDraft {
    id: string;
    data: GymFormData;
    stepIndex: number;
    updatedAt: string;
}

const DRAFTS_COLLECTION_KEY_PREFIX = 'gym_creation_drafts_';
const LEGACY_DRAFT_KEY_PREFIX = 'gym_creation_draft_';

export const GymDraftService = {
    /**
     * Retrieve all saved drafts for a user, sorted newest first.
     * Automatically migrates legacy single-draft storage if present.
     */
    async getAllDrafts(userId: string): Promise<GymDraft[]> {
        try {
            if (!userId) return [];

            let drafts: GymDraft[] = [];
            const raw = await AsyncStorage.getItem(`${DRAFTS_COLLECTION_KEY_PREFIX}${userId}`);
            if (raw) {
                try {
                    drafts = JSON.parse(raw) as GymDraft[];
                } catch {
                    drafts = [];
                }
            }

            // Check and migrate legacy single draft if it exists
            const legacyRaw = await AsyncStorage.getItem(`${LEGACY_DRAFT_KEY_PREFIX}${userId}`);
            if (legacyRaw) {
                try {
                    const legacy = JSON.parse(legacyRaw) as { data: GymFormData; stepIndex: number; updatedAt?: string };
                    if (legacy && legacy.data) {
                        const migratedId = 'draft_legacy_' + Date.now();
                        const migratedDraft: GymDraft = {
                            id: migratedId,
                            data: legacy.data,
                            stepIndex: legacy.stepIndex || 0,
                            updatedAt: legacy.updatedAt || new Date().toISOString(),
                        };
                        const exists = drafts.some(d => d.data.name === migratedDraft.data.name);
                        if (!exists) {
                            drafts.unshift(migratedDraft);
                        }
                    }
                } catch (e) {
                    console.error('Error parsing legacy draft:', e);
                } finally {
                    await AsyncStorage.removeItem(`${LEGACY_DRAFT_KEY_PREFIX}${userId}`).catch(() => {});
                    await AsyncStorage.setItem(`${DRAFTS_COLLECTION_KEY_PREFIX}${userId}`, JSON.stringify(drafts)).catch(() => {});
                }
            }

            return drafts.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        } catch (error) {
            console.error('Error getting all gym drafts:', error);
            return [];
        }
    },

    /**
     * Retrieve a specific draft by its ID.
     */
    async getDraftById(userId: string, draftId: string): Promise<GymDraft | null> {
        try {
            if (!userId || !draftId) return null;
            const drafts = await this.getAllDrafts(userId);
            return drafts.find(d => d.id === draftId) || null;
        } catch (error) {
            console.error('Error loading gym draft by ID:', error);
            return null;
        }
    },

    /**
     * Save or update a draft by draftId.
     */
    async saveDraft(userId: string, draftId: string, data: GymFormData, stepIndex: number): Promise<GymDraft | null> {
        try {
            if (!userId || !draftId) return null;
            const drafts = await this.getAllDrafts(userId);

            const updatedDraft: GymDraft = {
                id: draftId,
                data,
                stepIndex,
                updatedAt: new Date().toISOString(),
            };

            const existingIndex = drafts.findIndex(d => d.id === draftId);
            if (existingIndex >= 0) {
                drafts[existingIndex] = updatedDraft;
            } else {
                drafts.unshift(updatedDraft);
            }

            await AsyncStorage.setItem(`${DRAFTS_COLLECTION_KEY_PREFIX}${userId}`, JSON.stringify(drafts));
            return updatedDraft;
        } catch (error) {
            console.error('Error saving gym draft:', error);
            return null;
        }
    },

    /**
     * Delete a single draft by ID.
     */
    async deleteDraft(userId: string, draftId: string): Promise<void> {
        try {
            if (!userId || !draftId) return;
            const drafts = await this.getAllDrafts(userId);
            const filtered = drafts.filter(d => d.id !== draftId);
            await AsyncStorage.setItem(`${DRAFTS_COLLECTION_KEY_PREFIX}${userId}`, JSON.stringify(filtered));
        } catch (error) {
            console.error('Error deleting gym draft:', error);
        }
    },

    /**
     * Backward-compatibility aliases
     */
    async getDraft(userId: string): Promise<GymDraft | null> {
        const drafts = await this.getAllDrafts(userId);
        return drafts[0] || null;
    },

    async clearDraft(userId: string): Promise<void> {
        try {
            if (!userId) return;
            await AsyncStorage.removeItem(`${DRAFTS_COLLECTION_KEY_PREFIX}${userId}`);
            await AsyncStorage.removeItem(`${LEGACY_DRAFT_KEY_PREFIX}${userId}`);
        } catch (error) {
            console.error('Error clearing all gym drafts:', error);
        }
    },
};
