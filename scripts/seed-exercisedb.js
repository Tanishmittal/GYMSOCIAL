/**
 * Script to fetch ExerciseDB dataset with real animated GIFs, normalize it, and generate a migration and local catalog.
 * Usage: node scripts/seed-exercisedb.js
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const DATA_URL = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/data/exercises.json';
const MEDIA_BASE_URL = 'https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/';

async function fetchJSON(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    return await res.json();
}

function toTitleCase(str) {
    if (!str) return '';
    return String(str)
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ')
        .replace(/\b(And|Of|The|In|On|At|With|To)\b/g, match => match.toLowerCase());
}

function extractString(val) {
    if (!val) return '';
    if (typeof val === 'string') return val;
    if (typeof val === 'object') {
        return val.en || val.tr || Object.values(val)[0] || '';
    }
    return String(val);
}

function mapMuscleCategory(target, bodyPart, categoryStr) {
    const t = (target || '').toLowerCase();
    const b = (bodyPart || '').toLowerCase();
    const c = (categoryStr || '').toLowerCase();

    if (c === 'cardio' || b === 'cardio' || t === 'cardiovascular system') {
        return { category: 'Cardio', bodyPart: 'Cardio', targetMuscle: 'Cardiovascular' };
    }
    if (t.includes('pectoral') || t.includes('chest') || b.includes('chest')) {
        return { category: 'Chest', bodyPart: 'Chest', targetMuscle: 'Pectorals' };
    }
    if (t.includes('lat') || t.includes('lats') || t.includes('back') || t.includes('traps') || b.includes('back')) {
        return { category: 'Back', bodyPart: 'Back', targetMuscle: toTitleCase(t || 'Back') };
    }
    if (t.includes('quad') || t.includes('glute') || t.includes('hamstring') || t.includes('calf') || t.includes('calves') || b.includes('leg') || b.includes('upper legs') || b.includes('lower legs')) {
        return { category: 'Legs', bodyPart: toTitleCase(b || 'Legs'), targetMuscle: toTitleCase(t || 'Legs') };
    }
    if (t.includes('deltoid') || t.includes('shoulder') || b.includes('shoulder')) {
        return { category: 'Shoulders', bodyPart: 'Shoulders', targetMuscle: toTitleCase(t || 'Shoulders') };
    }
    if (t.includes('bicep') || t.includes('tricep') || t.includes('forearm') || b.includes('arm')) {
        return { category: 'Arms', bodyPart: toTitleCase(b || 'Arms'), targetMuscle: toTitleCase(t || 'Arms') };
    }
    if (t.includes('abs') || t.includes('abdominal') || t.includes('oblique') || b.includes('waist') || b.includes('core')) {
        return { category: 'Core', bodyPart: 'Waist', targetMuscle: 'Abdominals' };
    }

    return { category: 'Other', bodyPart: toTitleCase(b || 'Full Body'), targetMuscle: toTitleCase(t || 'General') };
}

function escapeSql(str) {
    if (str === null || str === undefined) return 'NULL';
    return "'" + String(str).replace(/'/g, "''") + "'";
}

function escapeSqlArray(arr) {
    if (!arr || !Array.isArray(arr) || arr.length === 0) return "'{}'::text[]";
    const escapedItems = arr.map(item => `"${String(item).replace(/"/g, '\\"').replace(/'/g, "''")}"`).join(',');
    return `'{${escapedItems}}'::text[]`;
}

async function main() {
    console.log('Fetching 1,300+ ExerciseDB exercises with animated GIFs...');
    let rawExercises = [];
    try {
        rawExercises = await fetchJSON(DATA_URL);
        console.log(`Successfully fetched ${rawExercises.length} raw exercises.`);
    } catch (err) {
        console.error('Failed to fetch from remote URL:', err.message);
        process.exit(1);
    }

    // Process and normalize
    const processed = rawExercises.map(item => {
        const rawName = extractString(item.name);
        const name = toTitleCase(rawName);
        const rawBodyPart = extractString(item.body_part || item.category);
        const rawTarget = extractString(item.target || item.muscle_group);
        const rawCategory = extractString(item.category);
        const rawEquipment = extractString(item.equipment);

        const { category, bodyPart, targetMuscle } = mapMuscleCategory(rawTarget, rawBodyPart, rawCategory);

        const primaryMuscles = rawTarget ? [toTitleCase(rawTarget)] : [targetMuscle];
        const rawSecondary = Array.isArray(item.secondary_muscles) ? item.secondary_muscles.map(extractString) : [];
        const secondaryMuscles = rawSecondary.map(toTitleCase).filter(Boolean);
        const musclesWorked = Array.from(new Set([...primaryMuscles, ...secondaryMuscles]));
        
        const equipment = toTitleCase(rawEquipment || 'Body Weight');

        let gifUrl = '';
        if (item.gif_url) {
            gifUrl = item.gif_url.startsWith('http') ? item.gif_url : `${MEDIA_BASE_URL}${item.gif_url}`;
        }

        let mediaUrl = '';
        if (item.image) {
            mediaUrl = item.image.startsWith('http') ? item.image : `${MEDIA_BASE_URL}${item.image}`;
        } else {
            mediaUrl = gifUrl;
        }

        const images = [mediaUrl, gifUrl].filter(Boolean);

        let instructions = [];
        if (item.instruction_steps && item.instruction_steps.en && Array.isArray(item.instruction_steps.en)) {
            instructions = item.instruction_steps.en;
        } else if (item.instructions) {
            if (Array.isArray(item.instructions)) {
                instructions = item.instructions.map(extractString);
            } else if (typeof item.instructions === 'string') {
                instructions = [item.instructions];
            }
        }

        const externalId = String(item.id || item.media_id || name.replace(/[^a-zA-Z0-9]/g, '_'));

        return {
            id: externalId,
            externalId,
            name,
            category,
            bodyPart,
            targetMuscle,
            primaryMuscles,
            secondaryMuscles,
            musclesWorked,
            equipment,
            equipmentType: equipment,
            mediaUrl,
            gifUrl,
            images,
            instructions,
            level: 'Beginner',
            force: null
        };
    });

    console.log(`Normalized ${processed.length} exercises with working animated GIFs.`);

    // 1. Write local catalog fallback JSON
    const catalogPath = path.join(__dirname, '..', 'src', 'constants', 'exercise-catalog.json');
    fs.writeFileSync(catalogPath, JSON.stringify(processed, null, 2), 'utf8');
    console.log(`Saved local exercise catalog (${processed.length} items) to:\n${catalogPath}`);

    // 2. Generate SQL Migration
    const migrationFilePath = path.join(__dirname, '..', 'supabase', 'migrations', '20260824000001_enhance_and_seed_exercisedb.sql');
    
    let sql = `-- Migration: Enhance public.exercises table with ExerciseDB fields and Seed Catalog
-- Description: Adds rich metadata columns and populates standard exercise catalog with GIFs

-- 1. Schema Expansion
ALTER TABLE public.exercises
    ADD COLUMN IF NOT EXISTS body_part text,
    ADD COLUMN IF NOT EXISTS secondary_muscles text[],
    ADD COLUMN IF NOT EXISTS muscles_worked text[],
    ADD COLUMN IF NOT EXISTS equipment text,
    ADD COLUMN IF NOT EXISTS media_url text,
    ADD COLUMN IF NOT EXISTS gif_url text,
    ADD COLUMN IF NOT EXISTS instructions text[],
    ADD COLUMN IF NOT EXISTS external_id text;

-- 2. Indexes for search and categorization
CREATE INDEX IF NOT EXISTS idx_exercises_category ON public.exercises(category);
CREATE INDEX IF NOT EXISTS idx_exercises_body_part ON public.exercises(body_part);
CREATE INDEX IF NOT EXISTS idx_exercises_target_muscle ON public.exercises(target_muscle);
CREATE INDEX IF NOT EXISTS idx_exercises_name ON public.exercises(name);
CREATE INDEX IF NOT EXISTS idx_exercises_external_id ON public.exercises(external_id);

-- 3. Unique Constraint on external_id to prevent duplicates
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'exercises_external_id_key'
    ) THEN
        ALTER TABLE public.exercises ADD CONSTRAINT exercises_external_id_key UNIQUE (external_id);
    END IF;
END $$;

-- 4. RLS Policy Ensure
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'exercises' AND policyname = 'Exercises are viewable by everyone') THEN
        CREATE POLICY "Exercises are viewable by everyone" ON public.exercises FOR SELECT USING (true);
    END IF;
END $$;

-- 5. Seed Exercise Catalog
INSERT INTO public.exercises (
    external_id,
    name,
    category,
    body_part,
    target_muscle,
    equipment,
    equipment_type,
    gif_url,
    media_url,
    secondary_muscles,
    muscles_worked,
    instructions
)
VALUES
`;

    const valueRows = processed.map(ex => {
        return `    (${escapeSql(ex.externalId)}, ${escapeSql(ex.name)}, ${escapeSql(ex.category)}, ${escapeSql(ex.bodyPart)}, ${escapeSql(ex.targetMuscle)}, ${escapeSql(ex.equipment)}, ${escapeSql(ex.equipment)}, ${escapeSql(ex.gifUrl)}, ${escapeSql(ex.mediaUrl)}, ${escapeSqlArray(ex.secondaryMuscles)}, ${escapeSqlArray(ex.musclesWorked)}, ${escapeSqlArray(ex.instructions)})`;
    });

    sql += valueRows.join(',\n') + '\n';
    sql += `ON CONFLICT (external_id) DO UPDATE SET
    name = EXCLUDED.name,
    category = EXCLUDED.category,
    body_part = EXCLUDED.body_part,
    target_muscle = EXCLUDED.target_muscle,
    equipment = EXCLUDED.equipment,
    equipment_type = EXCLUDED.equipment_type,
    gif_url = EXCLUDED.gif_url,
    media_url = EXCLUDED.media_url,
    secondary_muscles = EXCLUDED.secondary_muscles,
    muscles_worked = EXCLUDED.muscles_worked,
    instructions = EXCLUDED.instructions;
`;

    fs.writeFileSync(migrationFilePath, sql, 'utf8');
    console.log(`Generated migration with ${processed.length} exercises at:\n${migrationFilePath}`);
}

main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
