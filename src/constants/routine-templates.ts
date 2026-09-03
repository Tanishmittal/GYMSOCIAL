export interface RoutineTemplate {
    id: string;
    name: string;
    description: string;
    is_template: boolean;
    structure: {
        days: {
            id: string;
            day_number: number;
            name: string;
            is_rest_day: boolean;
            rest_notes?: string;
            exercises: {
                exercise_name: string;
                target_sets: number;
                target_reps: string;
                target_weight_kg?: number;
            }[];
        }[];
    };
}

export const OFFICIAL_ROUTINE_TEMPLATES: RoutineTemplate[] = [
    {
        id: 'template-classic-7day',
        name: 'Classic 7-Day Fitness Split',
        description: 'Comprehensive 7-day routine covering push, pull, legs, power, and active recovery.',
        is_template: true,
        structure: {
            days: [
                {
                    id: 't1-d1',
                    day_number: 1,
                    name: 'Chest & Triceps',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Bench Press', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Barbell Incline Bench Press', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Dumbbell Incline Chest Fly', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Parallel Bar Dips', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Reverse-Grip Tricep Pushdown', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Dumbbell Seated Overhead Tricep Extension', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't1-d2',
                    day_number: 2,
                    name: 'Back & Biceps',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Deadlift', target_sets: 4, target_reps: '6' },
                        { exercise_name: 'Barbell Bent Over Row', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Lat Pulldown', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Machine Seated Cable Row', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Barbell Curl', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Dumbbell Hammer Curl', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't1-d3',
                    day_number: 3,
                    name: 'Rest & Mobility',
                    is_rest_day: true,
                    rest_notes: '30 min light cardio, mobility & foam rolling',
                    exercises: [],
                },
                {
                    id: 't1-d4',
                    day_number: 4,
                    name: 'Legs & Core',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Squat', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Machine Horizontal Leg Press', target_sets: 4, target_reps: '10' },
                        { exercise_name: 'Barbell Romanian Deadlift', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Standing Calf Raise (Machine)', target_sets: 4, target_reps: '15' },
                        { exercise_name: 'Hanging Knee Raises', target_sets: 3, target_reps: '15' },
                    ],
                },
                {
                    id: 't1-d5',
                    day_number: 5,
                    name: 'Shoulders & Traps',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Overhead Press', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '15' },
                        { exercise_name: 'Dumbbell Front Raise', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Cable Rope Face Pulls', target_sets: 4, target_reps: '12' },
                        { exercise_name: 'Barbell Shrug', target_sets: 4, target_reps: '10' },
                    ],
                },
                {
                    id: 't1-d6',
                    day_number: 6,
                    name: 'Upper Body Power',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Incline Bench Press', target_sets: 4, target_reps: '6' },
                        { exercise_name: 'Dumbbell Seated Overhead Press', target_sets: 3, target_reps: '8' },
                        { exercise_name: 'Lat Pulldown', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Parallel Bar Dips', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Cable Bar Curl', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't1-d7',
                    day_number: 7,
                    name: 'Full Recovery Day',
                    is_rest_day: true,
                    rest_notes: 'Full rest day. Focus on hydration and nutrition',
                    exercises: [],
                },
            ],
        },
    },
    {
        id: 'template-ppl-6day',
        name: '6-Day Push Pull Legs (PPL)',
        description: 'High-frequency hypertrophy split visiting every muscle group twice per week with 5-6 exercises per workout.',
        is_template: true,
        structure: {
            days: [
                {
                    id: 't2-d1',
                    day_number: 1,
                    name: 'Push A (Chest & Shoulders)',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Bench Press', target_sets: 4, target_reps: '6-8' },
                        { exercise_name: 'Barbell Overhead Press', target_sets: 3, target_reps: '8-10' },
                        { exercise_name: 'Barbell Incline Bench Press', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Cable High-to-Low Fly', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '15' },
                        { exercise_name: 'Reverse-Grip Tricep Pushdown', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't2-d2',
                    day_number: 2,
                    name: 'Pull A (Back & Biceps)',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Bent Over Row', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Lat Pulldown', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Machine Seated Cable Row', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Cable Rope Face Pulls', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Dumbbell Curl', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Dumbbell Hammer Curl', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't2-d3',
                    day_number: 3,
                    name: 'Legs A (Quads Focus)',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Squat', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Machine Horizontal Leg Press', target_sets: 4, target_reps: '10' },
                        { exercise_name: 'Machine Leg Extension', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Barbell Romanian Deadlift', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Standing Calf Raise (Machine)', target_sets: 4, target_reps: '15' },
                    ],
                },
                {
                    id: 't2-d4',
                    day_number: 4,
                    name: 'Push B (Delts & Triceps)',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Incline Bench Press', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Dumbbell Seated Overhead Press', target_sets: 3, target_reps: '8' },
                        { exercise_name: 'Cable High-to-Low Fly', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Dumbbell Lateral Raise', target_sets: 4, target_reps: '15' },
                        { exercise_name: 'Parallel Bar Dips', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Dumbbell Seated Overhead Tricep Extension', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't2-d5',
                    day_number: 5,
                    name: 'Pull B (Lats & Rear Delts)',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Lat Pulldown', target_sets: 4, target_reps: '10' },
                        { exercise_name: 'Barbell Deadlift', target_sets: 3, target_reps: '6' },
                        { exercise_name: 'Machine Seated Cable Row', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Dumbbell Rear Delt Fly', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Barbell Curl', target_sets: 3, target_reps: '10' },
                    ],
                },
                {
                    id: 't2-d6',
                    day_number: 6,
                    name: 'Legs B (Posterior Focus)',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Romanian Deadlift', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Walking Lunge', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Lying Leg Curl', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Standing Calf Raise (Machine)', target_sets: 4, target_reps: '15' },
                        { exercise_name: 'Hanging Knee Raises', target_sets: 3, target_reps: '15' },
                    ],
                },
            ],
        },
    },
    {
        id: 'template-upper-lower-4day',
        name: '4-Day Upper / Lower Split',
        description: 'Optimal 4-day split balancing heavy strength, volume, and recovery with 5-6 exercises per session.',
        is_template: true,
        structure: {
            days: [
                {
                    id: 't3-d1',
                    day_number: 1,
                    name: 'Upper Body A',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Bench Press', target_sets: 4, target_reps: '6' },
                        { exercise_name: 'Barbell Bent Over Row', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Barbell Overhead Press', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Lat Pulldown', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Reverse-Grip Tricep Pushdown', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Barbell Curl', target_sets: 3, target_reps: '10' },
                    ],
                },
                {
                    id: 't3-d2',
                    day_number: 2,
                    name: 'Lower Body A',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Squat', target_sets: 4, target_reps: '6' },
                        { exercise_name: 'Barbell Romanian Deadlift', target_sets: 3, target_reps: '8' },
                        { exercise_name: 'Machine Horizontal Leg Press', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Machine Leg Extension', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Standing Calf Raise (Machine)', target_sets: 4, target_reps: '15' },
                    ],
                },
                {
                    id: 't3-d3',
                    day_number: 3,
                    name: 'Rest & Recovery',
                    is_rest_day: true,
                    rest_notes: 'Active recovery walk, hydration, mobility',
                    exercises: [],
                },
                {
                    id: 't3-d4',
                    day_number: 4,
                    name: 'Upper Body B',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Incline Bench Press', target_sets: 4, target_reps: '8' },
                        { exercise_name: 'Lat Pulldown', target_sets: 4, target_reps: '10' },
                        { exercise_name: 'Dumbbell Seated Overhead Press', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Machine Seated Cable Row', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Parallel Bar Dips', target_sets: 3, target_reps: '12' },
                        { exercise_name: 'Dumbbell Hammer Curl', target_sets: 3, target_reps: '12' },
                    ],
                },
                {
                    id: 't3-d5',
                    day_number: 5,
                    name: 'Lower Body B',
                    is_rest_day: false,
                    exercises: [
                        { exercise_name: 'Barbell Deadlift', target_sets: 4, target_reps: '5' },
                        { exercise_name: 'Walking Lunge', target_sets: 3, target_reps: '10' },
                        { exercise_name: 'Lying Leg Curl', target_sets: 4, target_reps: '10' },
                        { exercise_name: 'Standing Calf Raise (Machine)', target_sets: 4, target_reps: '15' },
                        { exercise_name: 'Hanging Knee Raises', target_sets: 3, target_reps: '15' },
                    ],
                },
            ],
        },
    },
];
