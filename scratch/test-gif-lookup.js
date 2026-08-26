const exerciseCatalog = require('../src/constants/exercise-catalog.json');

function getExerciseGifByName(name) {
    if (!name) return undefined;
    const clean = name.replace(/\s*\(\d+x[^)]+\)/gi, '').trim().toLowerCase();
    
    // 1. Exact or substring match
    let match = exerciseCatalog.find((e) => {
        const catalogName = (e.name || '').toLowerCase();
        return catalogName === clean || clean.includes(catalogName) || catalogName.includes(clean);
    });

    // 2. Token overlap match fallback (e.g. "Overhead Press", "Leg Extension")
    if (!match) {
        const tokens = clean.split(/\s+/).filter(t => t.length > 2);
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

const testExercises = [
    'Barbell Bench Press',
    'Barbell Standing Overhead Press',
    'Cable Middle Fly',
    'Barbell Bent Over Row',
    'Cable Lat Pulldown',
    'Dumbbell Bicep Curl',
    'Barbell Squat',
    'Lever Extension Leg',
    'Standing Calf Raise',
    'Barbell Incline Bench Press',
    'Dumbbell Lateral Raise',
    'Cable Triceps Pushdown',
];

console.log('--- ENHANCED TEST RESULTS ---');
for (const ex of testExercises) {
    const gif = getExerciseGifByName(ex);
    console.log(`${ex} => ${gif ? 'FOUND: ' + gif.substring(0, 65) + '...' : 'NOT FOUND'}`);
}
