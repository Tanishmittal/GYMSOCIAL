const fs = require('fs');
const path = require('path');

const inputPath = path.join(__dirname, '../scratch/movekit_full_catalog.json');
const catalogPath = path.join(__dirname, '../src/constants/exercise-catalog.json');
const catalogGifBackupPath = path.join(__dirname, '../src/constants/exercise-catalog-gif.json');
const migrationPath = path.join(__dirname, '../supabase/migrations/20260902000001_rename_and_seed_movekit_exercises.sql');

if (!fs.existsSync(inputPath)) {
    console.error("MoveKit raw catalog file missing at", inputPath);
    process.exit(1);
}

// Step 1: Backup existing exercise-catalog.json to exercise-catalog-gif.json if not backed up yet
if (!fs.existsSync(catalogGifBackupPath) && fs.existsSync(catalogPath)) {
    fs.copyFileSync(catalogPath, catalogGifBackupPath);
    console.log(`Backed up existing exercise-catalog.json to ${catalogGifBackupPath}`);
}

const rawMovekit = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
console.log(`Loaded ${rawMovekit.length} MoveKit exercises.`);

function mapCategory(movementPattern, primaryMuscles) {
    const pm = (primaryMuscles && primaryMuscles[0] ? primaryMuscles[0] : '').toLowerCase();
    const mp = (movementPattern && movementPattern[0] ? movementPattern[0] : '').toLowerCase();

    if (pm.includes('chest') || pm.includes('pectoral')) return 'Chest';
    if (pm.includes('back') || pm.includes('lat') || pm.includes('trap')) return 'Back';
    if (pm.includes('quad') || pm.includes('glute') || pm.includes('hamstring') || pm.includes('calf') || pm.includes('calves') || pm.includes('leg') || pm.includes('adductor')) return 'Legs';
    if (pm.includes('shoulder') || pm.includes('deltoid') || pm.includes('delts')) return 'Shoulders';
    if (pm.includes('bicep') || pm.includes('tricep') || pm.includes('arm') || pm.includes('forearm')) return 'Arms';
    if (pm.includes('abs') || pm.includes('core') || pm.includes('oblique') || pm.includes('abdominal')) return 'Core';
    if (mp.includes('cardio') || pm.includes('cardio')) return 'Cardio';
    if (mp.includes('mobility') || mp.includes('stretch')) return 'Mobility';

    if (mp.includes('push')) return 'Chest';
    if (mp.includes('pull')) return 'Back';
    if (mp.includes('squat') || mp.includes('hinge') || mp.includes('lunge')) return 'Legs';

    return 'Other';
}

function mapBodyPart(primaryMuscles) {
    if (primaryMuscles && primaryMuscles.length > 0) {
        const pm = primaryMuscles[0].toLowerCase();
        if (pm.includes('abs') || pm.includes('core') || pm.includes('oblique')) return 'Waist';
        if (pm.includes('chest') || pm.includes('pectoral')) return 'Chest';
        if (pm.includes('back') || pm.includes('lat') || pm.includes('trap')) return 'Back';
        if (pm.includes('quad') || pm.includes('glute') || pm.includes('hamstring')) return 'Upper Legs';
        if (pm.includes('calf') || pm.includes('calves')) return 'Lower Legs';
        if (pm.includes('shoulder') || pm.includes('deltoid')) return 'Shoulders';
        if (pm.includes('bicep') || pm.includes('tricep') || pm.includes('forearm') || pm.includes('arm')) return 'Upper Arms';
        if (pm.includes('cardio')) return 'Cardio';
        return primaryMuscles[0];
    }
    return 'Full Body';
}

// Step 2: Format for exercise-catalog.json (matching Exercise interface)
const formattedCatalog = rawMovekit.map((item, index) => {
    const id = (index + 1).toString().padStart(4, '0');
    const primaryMuscle = (item.primaryMuscles && item.primaryMuscles[0]) || 'Full Body';
    const secondaryMuscles = item.secondaryMuscles || [];
    const equipment = (item.equipment && item.equipment[0]) || 'Bodyweight';
    const category = mapCategory(item.movementPattern, item.primaryMuscles);
    const bodyPart = mapBodyPart(item.primaryMuscles);
    const posterUrl = item.posterImageUrl || item.posterThumbUrl || '';
    const videoUrl = item.videoPreviewUrl || item.videoWatermarkedUrl || '';

    const musclesWorked = Array.from(new Set([primaryMuscle, ...secondaryMuscles]));

    return {
        id: id,
        externalId: `movekit-${item.id || item.slug}`,
        name: item.name,
        category: category,
        bodyPart: bodyPart,
        targetMuscle: primaryMuscle,
        primaryMuscles: item.primaryMuscles || [primaryMuscle],
        secondaryMuscles: secondaryMuscles,
        musclesWorked: musclesWorked,
        equipment: equipment,
        equipmentType: equipment,
        mediaUrl: posterUrl,
        gifUrl: videoUrl,
        posterUrl: posterUrl,
        images: [posterUrl, videoUrl].filter(Boolean),
        instructions: item.instructions || [],
        commonMistakes: item.commonMistakes || [],
        benefits: item.benefits || [],
        useCases: item.useCases || [],
        durationSeconds: item.durationSeconds || null,
        level: item.difficulty ? item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1) : 'Intermediate',
        force: null,
        description: item.shortDescription || item.longDescription || ''
    };
});

fs.writeFileSync(catalogPath, JSON.stringify(formattedCatalog, null, 2));
console.log(`Updated ${catalogPath} with ${formattedCatalog.length} MoveKit exercises (${(fs.statSync(catalogPath).size / 1024).toFixed(1)} KB).`);

// Step 3: Generate SQL Migration
function escapeSql(str) {
    if (str === null || str === undefined) return 'NULL';
    return "'" + String(str).replace(/'/g, "''") + "'";
}

function escapeSqlArray(arr) {
    if (!arr || !Array.isArray(arr) || arr.length === 0) return "'{}'::text[]";
    const escapedItems = arr.map(item => `"${String(item).replace(/"/g, '\\"').replace(/'/g, "''")}"`).join(',');
    return `'{${escapedItems}}'::text[]`;
}

let sql = `-- Migration: Rename existing exercises table to exercise_gif and seed MoveKit 3D Exercises
-- Generated on ${new Date().toISOString()}

-- Step 1: Rename existing exercises table to exercise_gif if exercises exists and exercise_gif does not
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'exercises')
       AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'exercise_gif') THEN
        ALTER TABLE public.exercises RENAME TO exercise_gif;
    END IF;
END $$;

-- Step 2: Create new public.exercises table with exact matching schema
CREATE TABLE IF NOT EXISTS public.exercises (
    id text PRIMARY KEY,
    external_id text UNIQUE,
    name text NOT NULL,
    category text,
    body_part text,
    target_muscle text,
    equipment text,
    equipment_type text,
    gif_url text,
    poster_url text,
    secondary_muscles text[],
    muscles_worked text[],
    instructions text[],
    common_mistakes text[],
    benefits text[],
    use_cases text[],
    duration_seconds numeric,
    difficulty text,
    description text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Step 3: Add Indexes
CREATE INDEX IF NOT EXISTS idx_exercises_category ON public.exercises(category);
CREATE INDEX IF NOT EXISTS idx_exercises_body_part ON public.exercises(body_part);
CREATE INDEX IF NOT EXISTS idx_exercises_target_muscle ON public.exercises(target_muscle);
CREATE INDEX IF NOT EXISTS idx_exercises_name ON public.exercises(name);

-- Step 4: Enable RLS and Policies
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'exercises' AND policyname = 'Exercises are viewable by everyone') THEN
        CREATE POLICY "Exercises are viewable by everyone" ON public.exercises FOR SELECT USING (true);
    END IF;
END $$;

-- Enable RLS for exercise_gif if present
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'exercise_gif') THEN
        ALTER TABLE public.exercise_gif ENABLE ROW LEVEL SECURITY;
        IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'exercise_gif' AND policyname = 'Exercise GIF is viewable by everyone') THEN
            CREATE POLICY "Exercise GIF is viewable by everyone" ON public.exercise_gif FOR SELECT USING (true);
        END IF;
    END IF;
END $$;

-- Step 5: Seed MoveKit 3D Exercises into public.exercises
INSERT INTO public.exercises (
    id, external_id, name, category, body_part, target_muscle, equipment, equipment_type,
    gif_url, poster_url, secondary_muscles, muscles_worked, instructions, common_mistakes, benefits, use_cases, duration_seconds, difficulty, description
) VALUES
`;

const rows = formattedCatalog.map(ex => {
    return `(
    ${escapeSql(ex.id)},
    ${escapeSql(ex.externalId)},
    ${escapeSql(ex.name)},
    ${escapeSql(ex.category)},
    ${escapeSql(ex.bodyPart)},
    ${escapeSql(ex.targetMuscle)},
    ${escapeSql(ex.equipment)},
    ${escapeSql(ex.equipmentType)},
    ${escapeSql(ex.gifUrl)},
    ${escapeSql(ex.posterUrl)},
    ${escapeSqlArray(ex.secondaryMuscles)},
    ${escapeSqlArray(ex.musclesWorked)},
    ${escapeSqlArray(ex.instructions)},
    ${escapeSqlArray(ex.commonMistakes)},
    ${escapeSqlArray(ex.benefits)},
    ${escapeSqlArray(ex.useCases)},
    ${ex.durationSeconds ? ex.durationSeconds : 'NULL'},
    ${escapeSql(ex.level)},
    ${escapeSql(ex.description)}
)`;
});

sql += rows.join(',\n') + '\nON CONFLICT (id) DO UPDATE SET\n';
sql += `    external_id = EXCLUDED.external_id,\n`;
sql += `    name = EXCLUDED.name,\n`;
sql += `    category = EXCLUDED.category,\n`;
sql += `    body_part = EXCLUDED.body_part,\n`;
sql += `    target_muscle = EXCLUDED.target_muscle,\n`;
sql += `    equipment = EXCLUDED.equipment,\n`;
sql += `    equipment_type = EXCLUDED.equipment_type,\n`;
sql += `    gif_url = EXCLUDED.gif_url,\n`;
sql += `    poster_url = EXCLUDED.poster_url,\n`;
sql += `    secondary_muscles = EXCLUDED.secondary_muscles,\n`;
sql += `    muscles_worked = EXCLUDED.muscles_worked,\n`;
sql += `    instructions = EXCLUDED.instructions,\n`;
sql += `    common_mistakes = EXCLUDED.common_mistakes,\n`;
sql += `    benefits = EXCLUDED.benefits,\n`;
sql += `    use_cases = EXCLUDED.use_cases,\n`;
sql += `    duration_seconds = EXCLUDED.duration_seconds,\n`;
sql += `    difficulty = EXCLUDED.difficulty,\n`;
sql += `    description = EXCLUDED.description;\n`;

fs.writeFileSync(migrationPath, sql);
console.log(`Generated migration script at ${migrationPath} (${(fs.statSync(migrationPath).size / 1024).toFixed(1)} KB).`);
