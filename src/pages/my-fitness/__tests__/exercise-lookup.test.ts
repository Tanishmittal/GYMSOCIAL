import { supabase } from '@/services/client';
import { FitnessTrackingService } from '@/services/fitness-tracking.service';
import catalog from '@/constants/exercise-catalog.json';

jest.mock('@/services/client', () => ({ supabase: { from: jest.fn() } }));

test('exercise detail requests one name and falls back to local data offline', async () => {
    const limit = jest.fn().mockResolvedValueOnce({ data: [{ name: 'Press', equipment_type: 'Barbell' }] })
        .mockRejectedValueOnce(new Error('offline'));
    const ilike = jest.fn(() => ({ limit }));
    (supabase.from as jest.Mock).mockReturnValue({ select: () => ({ ilike }) });
    expect(await FitnessTrackingService.getExerciseByName('Press')).toMatchObject({ equipment: 'Barbell' });
    expect(ilike).toHaveBeenCalledWith('name', 'press');
    expect(limit).toHaveBeenCalledWith(1);
    expect(await FitnessTrackingService.getExerciseByName(catalog[0].name)).toMatchObject({ name: catalog[0].name });
});
