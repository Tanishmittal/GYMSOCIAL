/**
 * Shared configuration and static selection lists
 */

export const PRIVACY_POLICY_URL = 'https://www.gymsocial.in/privacy-policy.html';

export const AMENITIES_LIST = [
    'Sauna', 'Pool', 'WiFi', 'Parking', 'Showers', 'Lockers',
    'Smoothie Bar', 'Towel Service', 'Steam Room', 'Cold Plunge',
    'Physiotherapy', 'Childcare', '24/7 Access'
];

export const EQUIPMENT_LIST = [
    'Squat Racks', 'Dumbbells', 'Treadmills', 'Bench Press',
    'Kettlebells', 'Rowing Machines', 'Ellipticals', 'Cable Machines',
    'Olympic Platforms', 'Boxing Ring', 'Turf Area', 'Free Weights'
];

export const FITNESS_GOALS = [
    { id: 'muscle', label: 'Build Muscle', emoji: '💪' },
    { id: 'weight', label: 'Lose Weight', emoji: '🔥' },
    { id: 'active', label: 'Stay Active', emoji: '🏃' },
    { id: 'strength', label: 'Get Stronger', emoji: '🏋️' },
    { id: 'technique', label: 'Learn Techniques', emoji: '📚' },
];

export const NUTRITION_DEFAULTS = {
    targetCalories: 2500,
    targetProtein: 180,
    targetCarbs: 250,
    targetFats: 80,
    waterGoalMl: 3000,
    glassSizeMl: 250,
    defaultMealCalories: 300
};

export const DEFAULT_USER_TITLE = 'Gym Enthusiast';

export const SESSION_TYPES = [
    { id: 'access', title: 'Gym Access', icon: 'figure.run', price: '$15' },
    { id: 'class', title: 'Group Class', icon: 'person.2.fill', price: '$25' },
];

export const TIME_SLOTS = [
    '06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM',
    '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM',
    '04:00 PM', '05:00 PM', '06:00 PM', '07:00 PM',
];
