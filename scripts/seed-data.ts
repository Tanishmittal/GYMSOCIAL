import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error('Missing Supabase credentials in .env');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
    console.log('🌱 Seeding mock data...');

    // 1. Get current user
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        console.warn('⚠️ No authenticated user found. Seeding will only work if RLS allows or if you use a SERVICE_ROLE_KEY.');
    }

    const currentUserId = user?.id;

    // Mock Profiles (excluding the current user)
    const users = [
        {
            id: 'a1111111-1111-1111-1111-a11111111111',
            username: 'fitness_junkie',
            full_name: 'Sarah Chen',
            avatar_url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
            bio: 'Consistency is key! 💪 Marathon runner & HIIT lover.',
            title: 'Endurance Athlete',
            is_trainer: false,
            is_verified: true
        },
        {
            id: 'b2222222-2222-2222-2222-b22222222222',
            username: 'yoga_flow',
            full_name: 'Elena Rodriguez',
            avatar_url: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
            bio: 'Finding balance through movement. 🧘‍♀️',
            title: 'Yoga Instructor',
            is_trainer: true,
            is_verified: true
        }
    ];

    // Note: These inserts will likely fail with ANON_KEY if RLS is strict.
    // This is best run as a SQL script or with a Service Role.

    console.log('This script uses the ANON_KEY and might be restricted by RLS.');
    console.log('Recommended: Run the generated seed_data.sql in your Supabase SQL Editor instead.');

    // Example of what would be inserted:
    /*
    const { data: posts } = await supabase.from('posts').insert([
      {
        author_id: currentUserId || users[0].id,
        content: 'Morning run done! Feeling energized. 🏃‍♀️✨',
        image_url: 'https://images.unsplash.com/photo-1502675135487-e971002a6adb?w=800',
        location: 'Central Park, NY',
        stats: [{ label: 'Distance', value: '8.5 km' }]
      }
    ]);
    */
}

seed().catch(console.error);
