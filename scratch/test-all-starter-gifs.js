const exerciseCatalog = require('../src/constants/exercise-catalog.json');

function getExerciseGifByName(name) {
    if (!name) return undefined;
    const clean = name.replace(/\s*\(\d+x[^)]+\)/gi, '').trim().toLowerCase();
    let match = exerciseCatalog.find((e) => {
        const catalogName = (e.name || '').toLowerCase();
        return catalogName === clean || clean.includes(catalogName) || catalogName.includes(clean);
    });

    if (!match) {
        const tokens = clean.split(/\s+/).filter((t) => t.length > 2);
        let bestScore = 0;
        let bestMatch = null;
        for (const e of exerciseCatalog) {
            const catalogName = (e.name || '').toLowerCase();
            let score = 0;
            for (const token of tokens) {
                if (catalogName.includes(token)) score++;
            }
            if (score > bestScore) {
                bestScore = score;
                bestMatch = e;
            }
        }
        if (bestScore >= Math.min(2, tokens.length)) {
            match = bestMatch;
        }
    }

    return match?.gifUrl || match?.mediaUrl || match?.gif_url || match?.media_url;
}

const allExercises = [
    'Barbell Bench Press',
    'Barbell Incline Bench Press',
    'Dumbbell Fly',
    'Parallel Bar Dips',
    'Cable Triceps Pushdown',
    'Dumbbell Triceps Extension',
    'Barbell Deadlift',
    'Barbell Bent Over Row',
    'Cable Lat Pulldown',
    'Cable Seated Row',
    'Barbell Curl',
    'Dumbbell Hammer Curl',
    'Barbell Squat',
    'Leg Press',
    'Barbell Straight Back Stiff Leg Deadlift',
    'Standing Calf Raise',
    'Hanging Leg Raise',
    'Barbell Standing Overhead Press',
    'Dumbbell Lateral Raise',
    'Dumbbell Front Raise',
    'Cable Face Pull',
    'Barbell Shrug',
    'Dumbbell Shoulder Press',
    'Cable Rear Pulldown',
    'Cable Standing Bicep Curl',
    'Cable Middle Fly',
    'Dumbbell Reverse Fly',
    'Lever Extension Leg',
    'Lever Lying Leg Curl',
    'Dumbbell Lunge',
];

console.log('--- ALL STARTER EXERCISES GIF RESOLUTION ---');
let missing = 0;
for (const ex of allExercises) {
    const gif = getExerciseGifByName(ex);
    if (!gif) {
        console.log(`❌ NOT FOUND: ${ex}`);
        missing++;
    } else {
        console.log(`✅ ${ex}`);
    }
}
console.log(`\nResult: ${allExercises.length - missing}/${allExercises.length} found`);
