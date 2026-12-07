/**
 * Fitness Calculation Utilities (Phase 40)
 * implements Mifflin-St Jeor Equation and macro distribution logic.
 */

export interface MacroSuggestions {
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
}

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type FitnessGoal = 'fat_loss' | 'muscle_gain' | 'strength' | 'maintenance' | 'endurance';

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
};

export const FitnessCalculator = {
    /**
     * Calculate BMI
     */
    calculateBMI(weightKg: number, heightCm: number): number {
        if (!weightKg || !heightCm) return 0;
        const heightMeters = heightCm / 100;
        return parseFloat((weightKg / (heightMeters * heightMeters)).toFixed(1));
    },

    /**
     * Calculate BMR using Mifflin-St Jeor Equation
     */
    calculateBMR(weightKg: number, heightCm: number, age: number, gender: string = 'male'): number {
        if (!weightKg || !heightCm || !age) return 0;

        let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
        if (gender.toLowerCase() === 'male') {
            bmr += 5;
        } else {
            bmr -= 161;
        }
        return Math.round(bmr);
    },

    /**
     * Calculate TDEE (Total Daily Energy Expenditure)
     */
    calculateTDEE(bmr: number, activityLevel: ActivityLevel): number {
        const multiplier = ACTIVITY_MULTIPLIERS[activityLevel] || 1.2;
        return Math.round(bmr * multiplier);
    },

    /**
     * Suggest Calories and Macros based on TDEE and Goal
     */
    suggestMacros(tdee: number, goal: FitnessGoal, weightKg: number): MacroSuggestions {
        const safeTdee = Number.isFinite(tdee) && tdee > 0 ? tdee : 2000;
        const safeWeight = Number.isFinite(weightKg) && weightKg > 0 ? weightKg : 70;
        let calories = safeTdee;

        // Caloric Adjustments
        switch (goal) {
            case 'fat_loss':
                calories -= 500; // Standard 500kcal deficit
                break;
            case 'muscle_gain':
                calories += 300; // Clean bulk surplus
                break;
            case 'strength':
                calories += 200;
                break;
            case 'endurance':
                calories += 300;
                break;
            default:
                break;
        }

        calories = Math.max(1200, Math.round(calories));

        // Macro Rules
        // 1. Protein: ~2.2g per kg for muscle/strength focus, ~1.8g for others
        const proteinPerKg = (goal === 'muscle_gain' || goal === 'strength') ? 2.2 : 1.8;
        const proteinGrams = Math.max(40, Math.round(safeWeight * proteinPerKg));
        const proteinCals = proteinGrams * 4;

        // 2. Fats: 25% of total calories
        const fatCals = calories * 0.25;
        const fatGrams = Math.max(25, Math.round(fatCals / 9));

        // 3. Carbs: Remainder (floored at 0)
        const carbCals = Math.max(0, calories - proteinCals - fatCals);
        const carbGrams = Math.round(carbCals / 4);

        return {
            calories,
            protein: proteinGrams,
            carbs: carbGrams,
            fats: fatGrams,
        };
    }
};
