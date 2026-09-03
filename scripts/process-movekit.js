const fs = require('fs');
const path = require('path');

const inputPath = 'scratch/movekit_full_catalog.json';
const outputPathJson = 'src/constants/movekit-catalog.json';
const outputPathSql = 'seed_movekit_exercises.sql';

if (!fs.existsSync(inputPath)) {
    console.error("Input catalog file does not exist at", inputPath);
    process.exit(1);
}

const rawCatalog = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
console.log(`Processing ${rawCatalog.length} exercises from MoveKit...`);

const normalizedExercises = rawCatalog.map(item => {
    const primaryMuscle = (item.primaryMuscles && item.primaryMuscles[0]) || 'Full Body';
    const secondaryMuscles = item.secondaryMuscles || [];
    const equipment = (item.equipment && item.equipment[0]) || 'Bodyweight';
    const category = item.movementPattern?.[0] || 'Strength';

    return {
        id: `movekit-${item.id || item.slug}`,
        movekit_id: item.id,
        slug: item.slug,
        name: item.name,
        category: category,
        bodyPart: primaryMuscle,
        targetMuscle: primaryMuscle,
        secondaryMuscles: secondaryMuscles,
        equipment: equipment,
        difficulty: item.difficulty || 'intermediate',
        durationSeconds: item.durationSeconds || 5,
        videoUrl: item.videoPreviewUrl,
        posterUrl: item.posterImageUrl,
        shortDescription: item.shortDescription || '',
        longDescription: item.longDescription || '',
        instructions: item.instructions || [],
        commonMistakes: item.commonMistakes || [],
        benefits: item.benefits || [],
        useCases: item.useCases || [],
        tags: item.tags || []
    };
});

// Write normalized JSON to src/constants/movekit-catalog.json
fs.writeFileSync(outputPathJson, JSON.stringify(normalizedExercises, null, 2));
console.log(`Saved normalized catalog to ${outputPathJson} (${(fs.statSync(outputPathJson).size / 1024).toFixed(1)} KB)`);

// Generate SQL migration file
function escapeSql(str) {
    if (str === null || str === undefined) return 'NULL';
    return "'" + String(str).replace(/'/g, "''") + "'";
}

function escapeSqlArray(arr) {
    if (!arr || !Array.isArray(arr) || arr.length === 0) return "'{}'::text[]";
    const escapedItems = arr.map(item => `"${String(item).replace(/"/g, '\\"').replace(/'/g, "''")}"`).join(',');
    return `'{${escapedItems}}'::text[]`;
}

let sqlContent = `-- MoveKit 412 3D Exercise Animations Seed
-- Generated on ${new Date().toISOString()}

INSERT INTO exercises (
    id, name, category, body_part, target_muscle, secondary_muscles, equipment, 
    gif_url, poster_url, instructions, difficulty, description
) VALUES
`;

const valueRows = normalizedExercises.map(ex => {
    return `(
    ${escapeSql(ex.id)},
    ${escapeSql(ex.name)},
    ${escapeSql(ex.category)},
    ${escapeSql(ex.bodyPart)},
    ${escapeSql(ex.targetMuscle)},
    ${escapeSqlArray(ex.secondaryMuscles)},
    ${escapeSql(ex.equipment)},
    ${escapeSql(ex.videoUrl)},
    ${escapeSql(ex.posterUrl)},
    ${escapeSqlArray(ex.instructions)},
    ${escapeSql(ex.difficulty)},
    ${escapeSql(ex.shortDescription)}
)`;
});

sqlContent += valueRows.join(',\n') + '\nON CONFLICT (id) DO UPDATE SET\n';
sqlContent += `    name = EXCLUDED.name,\n`;
sqlContent += `    category = EXCLUDED.category,\n`;
sqlContent += `    body_part = EXCLUDED.body_part,\n`;
sqlContent += `    target_muscle = EXCLUDED.target_muscle,\n`;
sqlContent += `    secondary_muscles = EXCLUDED.secondary_muscles,\n`;
sqlContent += `    equipment = EXCLUDED.equipment,\n`;
sqlContent += `    gif_url = EXCLUDED.gif_url,\n`;
sqlContent += `    poster_url = EXCLUDED.poster_url,\n`;
sqlContent += `    instructions = EXCLUDED.instructions,\n`;
sqlContent += `    difficulty = EXCLUDED.difficulty,\n`;
sqlContent += `    description = EXCLUDED.description;\n`;

fs.writeFileSync(outputPathSql, sqlContent);
console.log(`Generated SQL seed script ${outputPathSql} (${(fs.statSync(outputPathSql).size / 1024).toFixed(1)} KB)`);
