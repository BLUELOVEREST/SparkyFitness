import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, Pressable } from 'react-native';
import { useCSSVariable } from 'uniwind';
import type { FoodEntry } from '../types/foodEntries';
import type { DailyGoals } from '../types/goals';
import type { ActiveMealPlanDayMeal } from '../types/mealPlan';
import type { MealType } from '../types/mealTypes';
import Icon from './Icon';
import Button from './ui/Button';
import { MEAL_CONFIG } from '../constants/meals';
import SwipeableFoodRow, { type FoodRowSelection } from './SwipeableFoodRow';
import { createMobileTranslator } from '../utils/mobileI18n';
import {
  calculateEntryNutrition,
  calculateMealNutrition,
  getMealGroupLabel,
  groupFoodEntriesByMealType,
  getMealTargetCalories,
  type MealGroup,
} from '../utils/mealNutrition';
import { useEnergyUnit } from '../hooks/useEnergyUnit';
import { usePreferences } from '../hooks/usePreferences';
import { formatTimeLabel } from '../utils/entryTimeDisplay';
import { energyUnitLabel, roundedEnergy } from '../utils/energyUnit';

interface FoodSummaryProps {
  onAddToMeal?: (id: string) => void;
  renderMealActions?: (group: MealGroup) => React.ReactNode;
  foodEntries: FoodEntry[];
  mealTypes: MealType[];
  goals?: DailyGoals;
  calorieGoal?: number;
  plannedMeals?: ActiveMealPlanDayMeal[];
  isLoggingPlannedMeal?: boolean;
  onLogPlannedMeal?: (meal: ActiveMealPlanDayMeal) => void;
  onPressPlannedMeal?: (meal: ActiveMealPlanDayMeal) => void;
  onAddFood?: () => void;
  onAdjustServing?: (entry: FoodEntry) => void;
  getRowSelection?: (entry: FoodEntry) => FoodRowSelection | undefined;
  onPressMealType?: (
    mealTypeId: string | null,
    mealTypeName: string,
    entries: FoodEntry[]
  ) => void;
}

const MEAL_EMOJIS: Record<string, string> = {
  breakfast: '☕',
  lunch: '🥪',
  snack: '🍏',
  snacks: '🍏',
  dinner: '🍽️',
};

interface MealSectionProps {
  onAdd?: () => void;
  actions?: React.ReactNode;
  group: MealGroup;
  goals?: DailyGoals;
  calorieGoal?: number;
  label?: string;
  target?: ActiveMealPlanDayMeal['target'];
  getRowSelection?: FoodSummaryProps['getRowSelection'];
  onAdjustServing?: (entry: FoodEntry) => void;
  onPressMealType?: (
    mealTypeId: string | null,
    mealTypeName: string,
    entries: FoodEntry[]
  ) => void;
  targetLabel?: string;
  isFirst?: boolean;
  isLast?: boolean;
}

const EmptyState: React.FC<{ label?: string; onAddFood?: () => void }> = ({
  label,
  onAddFood,
}) => {
  const { t } = useTranslation();
  const displayLabel =
    label ?? t('foodSummary.tapToAddFood', { defaultValue: 'Tap to add food' });
  return (
    <Pressable
      onPress={onAddFood}
      accessibilityRole="button"
      accessibilityLabel={t('foodSummary.tapToAddFood', {
        defaultValue: 'Tap to add food',
      })}
      className="rounded-xl p-4 mb-2 items-center py-6 border border-dashed border-border-strong"
    >
      <Text className="text-text-muted text-base">{displayLabel}</Text>
    </Pressable>
  );
};

const MealSection: React.FC<MealSectionProps> = ({
  group,
  actions,
  onAdd,
  goals,
  calorieGoal,
  label,
  target,
  onAdjustServing,
  onPressMealType,
  targetLabel,
  getRowSelection,
  isFirst = false,
  isLast = false,
}: MealSectionProps) => {
  const { t } = useTranslation();
  const accentPrimary = useCSSVariable('--color-accent-primary') as string;

  const emoji = group.isSystem
    ? MEAL_EMOJIS[group.name.toLowerCase()]
    : undefined;

  const displayLabel = label ?? getMealGroupLabel(group, t);
  // Single canonical MEAL_CONFIG lookup (read once, reuse both fields). A
  // custom category named "breakfast" still gets the neutral icon, never the
  // system one — ownership is decided by isSystem, not by the name.
  const systemConfig = group.isSystem
    ? MEAL_CONFIG[group.name.toLowerCase()]
    : undefined;
  const icon = systemConfig?.icon ?? 'meal-snack';

  const energyUnit = useEnergyUnit();
  const { preferences } = usePreferences();
  const startTime = formatTimeLabel(group.defaultTime, preferences?.time_format);
  const totalCalories = calculateMealNutrition(group.entries).values.calories;
  const targetCalories = React.useMemo(
    () => getMealTargetCalories(group.name, group.isSystem, goals, calorieGoal),
    [group.isSystem, group.name, goals, calorieGoal]
  );

  const headerContent = (
    <>
      {/* The meal icon sits on the timeline rail that runs past its entries. */}
      <View className="w-9 h-9 rounded-full bg-surface items-center justify-center">
        <View className="w-full h-full rounded-full bg-accent-primary/10 items-center justify-center">
          {emoji ? (
            <Text className="text-xl leading-none">{emoji}</Text>
          ) : (
            <Icon name={icon} size={18} color={accentPrimary} />
          )}
        </View>
      </View>
      <View className="flex-1">
        <Text className="text-base font-bold text-text-secondary">
          {displayLabel}
        </Text>
        {startTime && (
          <Text className="text-xs text-text-muted">
            {t('foodSummary.fromTime', {
              defaultValue: 'from {{time}}',
              time: startTime,
            })}
          </Text>
        )}
      </View>
      {(totalCalories > 0 || targetCalories > 0) && (
        <View className="bg-accent-primary/5 rounded-full px-2.5 py-0.5">
          <Text className="text-xs text-accent-primary font-semibold">
            {roundedEnergy(totalCalories, energyUnit)}
            {targetCalories > 0
              ? ` / ${roundedEnergy(targetCalories, energyUnit)}`
              : ''}{' '}
            {energyUnitLabel(energyUnit, t)}
          </Text>
        </View>
      )}
      {onPressMealType && (
        <Icon name="chevron-forward" size={14} color={accentPrimary} />
      )}
    </>
  );

  return (
    <View className="bg-surface rounded-xl px-4 py-2 shadow-sm relative">
      {/* Timeline vertical rail: runs through the header and entries, bridging across the gap to the next meal card */}
      <View
        className="absolute bg-border"
        style={{
          left: 33.5,
          width: 1,
          top: isFirst ? 34 : -8,
          bottom: isLast ? 28 : -8,
        }}
      />
      <View className="flex-row items-center gap-2">
        {onPressMealType ? (
          <Pressable
            onPress={() =>
              onPressMealType(group.mealTypeId, group.name, group.entries)
            }
            className="flex-1 flex-row gap-2 items-center"
            accessibilityRole="button"
            accessibilityLabel={t('foodSummary.nutritionBreakdown', {
              defaultValue: '{{label}} nutrition breakdown',
              label: displayLabel,
            })}
          >
            {headerContent}
          </Pressable>
        ) : (
          <View className="flex-1 flex-row gap-2 items-center">
            {headerContent}
          </View>
        )}
        {onAdd && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              displayLabel +
              ', ' +
              t('diary.addFood', { defaultValue: 'Add Food' })
            }
            hitSlop={8}
            onPress={onAdd}
            className="w-11 h-11 items-center justify-center"
          >
            <View className="h-7 w-7 rounded-full bg-accent-primary/10 items-center justify-center">
              <Icon name="add" size={19} color={accentPrimary} />
            </View>
          </Pressable>
        )}
      </View>
      {target && (
        <Text className="ml-11 text-xs text-text-muted mb-3">
          {t('foodSummary.macroTarget', {
            defaultValue: '{{target}}: C {{carbs}} / P {{protein}} / F {{fat}}',
            target: targetLabel,
            carbs: formatMacroTarget(target.carbs),
            protein: formatMacroTarget(target.protein),
            fat: formatMacroTarget(target.fat),
          })}
        </Text>
      )}
      <View>
        {group.entries.map((entry, index) => {
          const nutrition = calculateEntryNutrition(entry);
          return (
            <View key={entry.id || index} className="flex-row items-center">
              <View className="w-9 items-center">
                <View className="w-2.5 h-2.5 rounded-full border-2 border-accent-primary bg-surface" />
              </View>
              <View className="flex-1 ml-2">
                <SwipeableFoodRow
                  entry={entry}
                  nutrition={nutrition}
                  onAdjustServing={onAdjustServing}
                  selection={getRowSelection?.(entry)}
                />
              </View>
            </View>
          );
        })}
        {actions}
      </View>
    </View>
  );
};

const formatMacroTarget = (value: number) => `${Math.round(value)}g`;

const normalizeMealName = (value?: string | null) =>
  (value ?? '').trim().toLowerCase();

const matchesPlannedMeal = (
  entry: FoodEntry,
  plannedMeal: ActiveMealPlanDayMeal
) => {
  if (
    entry.meal_type_id &&
    plannedMeal.mealTypeId &&
    entry.meal_type_id === plannedMeal.mealTypeId
  ) {
    return true;
  }

  const entryMealType = normalizeMealName(entry.meal_type);
  return [plannedMeal.mealType, plannedMeal.key, plannedMeal.label].some(
    (value) => normalizeMealName(value) === entryMealType
  );
};

const PlannedMealCard: React.FC<{
  meal: ActiveMealPlanDayMeal;
  isLogging?: boolean;
  onLog?: (meal: ActiveMealPlanDayMeal) => void;
  onPress?: (meal: ActiveMealPlanDayMeal) => void;
  targetLabel: string;
  logFromPlanLabel: string;
  loggedFromPlanLabel: string;
}> = ({
  meal,
  isLogging,
  onLog,
  onPress,
  targetLabel,
  logFromPlanLabel,
  loggedFromPlanLabel,
}) => {
  const { t } = useTranslation();
  const accentPrimary = useCSSVariable('--color-accent-primary') as string;
  const isLogDisabled =
    !onLog || meal.logged || meal.items.length === 0 || !meal.mealTypeId || isLogging;

  return (
    <View className="bg-surface rounded-xl p-4 overflow-hidden shadow-sm border border-accent-primary/20">
      <Pressable
        onPress={() => onPress?.(meal)}
        disabled={!onPress}
        className="flex-row items-center gap-2 mb-2"
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={t('foodSummary.plannedMealDetails', {
          defaultValue: '{{label}} planned meal details',
          label: meal.label,
        })}
      >
        <Icon name="meal" size={18} color={accentPrimary} />
        <Text className="text-base font-bold text-text-secondary flex-1">
          {meal.label}
        </Text>
        <View className="bg-accent-primary/5 rounded-full px-2.5 py-0.5">
          <Text className="text-xs text-accent-primary font-semibold">
            {Math.round(meal.target.calories)}{' '}
            {t('foodSummary.caloriesUnit', { defaultValue: 'Cal' })}
          </Text>
        </View>
        {onPress && (
          <Icon name="chevron-forward" size={14} color={accentPrimary} />
        )}
      </Pressable>
      <Text className="text-xs text-text-muted mb-3">
        {t('foodSummary.macroTarget', {
          defaultValue: '{{target}}: C {{carbs}} / P {{protein}} / F {{fat}}',
          target: targetLabel,
          carbs: formatMacroTarget(meal.target.carbs),
          protein: formatMacroTarget(meal.target.protein),
          fat: formatMacroTarget(meal.target.fat),
        })}
      </Text>
      {meal.items.map((item) => (
        <View
          key={`${item.type}-${item.id}`}
          className="flex-row justify-between py-1"
        >
          <Text className="text-sm text-text-primary flex-1">{item.name}</Text>
          <Text className="text-sm text-text-muted">{item.amountLabel}</Text>
        </View>
      ))}
      <Button
        variant={meal.logged ? 'secondary' : 'primary'}
        className="mt-3"
        disabled={isLogDisabled}
        onPress={() => onLog?.(meal)}
      >
        {meal.logged ? loggedFromPlanLabel : logFromPlanLabel}
      </Button>
    </View>
  );
};

const FoodSummary: React.FC<FoodSummaryProps> = ({
  renderMealActions,
  onAddToMeal,
  foodEntries,
  mealTypes,
  goals,
  calorieGoal,
  plannedMeals,
  isLoggingPlannedMeal,
  onLogPlannedMeal,
  onPressPlannedMeal,
  onAddFood,
  onAdjustServing,
  onPressMealType,
  getRowSelection,
}) => {
  const { preferences } = usePreferences();
  const t = createMobileTranslator(preferences?.language);
  const plannedMealsWithItems =
    plannedMeals?.filter((meal) => meal.items.length > 0) ?? [];

  const groups = groupFoodEntriesByMealType(
    foodEntries,
    mealTypes,
    Boolean(renderMealActions)
  );
  const plannedLoggedMealSections = plannedMealsWithItems
    .map((meal) => ({
      meal,
      entries: foodEntries.filter((entry) => matchesPlannedMeal(entry, meal)),
    }))
    .filter((section) => section.entries.length > 0);
  const plannedLoggedMealKeys = new Set(
    plannedLoggedMealSections.map((section) => section.meal.key)
  );
  const plannedMealCards = plannedMealsWithItems.filter(
    (meal) => !plannedLoggedMealKeys.has(meal.key)
  );
  const plannedLoggedEntryIds = new Set(
    plannedLoggedMealSections.flatMap((section) =>
      section.entries.map((entry) => entry.id)
    )
  );
  // A logged plan section already provides its meal's diary actions. An
  // unlogged plan card is separate from the empty diary slot and its actions.
  const loggedMealTypeIds = new Set(
    plannedLoggedMealSections.map(({ meal }) => meal.mealTypeId)
  );
  const filteredGroups = groups
    .map((group) => ({
      ...group,
      entries: group.entries.filter(
        (entry) => !plannedLoggedEntryIds.has(entry.id)
      ),
    }))
    .filter(
      (group) =>
        group.entries.length > 0 ||
        (renderMealActions && !loggedMealTypeIds.has(group.mealTypeId))
    );
  const plannedLoggedGroups = plannedLoggedMealSections.map(
    ({ meal, entries }) => {
      const matchingType = meal.mealTypeId
        ? mealTypes.find((mealType) => mealType.id === meal.mealTypeId)
        : null;
      const group: MealGroup = {
        mealTypeId: meal.mealTypeId ?? null,
        name: matchingType?.name ?? meal.mealType ?? meal.label,
        sortOrder: matchingType?.sort_order ?? 9999,
        entries,
        isSystem: matchingType?.user_id === null,
        defaultTime: matchingType?.default_time ?? null,
      };
      return { meal, group };
    }
  );

  if (
    filteredGroups.length === 0 &&
    plannedMealCards.length === 0 &&
    plannedLoggedGroups.length === 0
  ) {
    return (
      <EmptyState
        label={t('foodSummary.tapToAddFood', {
          defaultValue: 'Tap to add food',
        })}
        onAddFood={onAddFood}
      />
    );
  }

  const sections = [
    ...plannedLoggedGroups,
    ...filteredGroups.map((group) => ({ group, meal: undefined })),
  ];

  return (
    <View className="gap-2 mb-2">
      {plannedMealCards.map((meal) => (
        <PlannedMealCard
          key={meal.key}
          meal={meal}
          isLogging={isLoggingPlannedMeal}
          onLog={onLogPlannedMeal}
          onPress={onPressPlannedMeal}
          targetLabel={t('foodSummary.target', { defaultValue: 'Target' })}
          logFromPlanLabel={t('foodSummary.logFromPlan', {
            defaultValue: 'Log from Plan',
          })}
          loggedFromPlanLabel={t('foodSummary.loggedFromPlan', {
            defaultValue: 'Logged from Plan',
          })}
        />
      ))}
      {sections.map(({ group, meal }, index) => (
        <MealSection
          key={
            meal
              ? `logged:${meal.key}`
              : group.mealTypeId
                ? `meal:${group.mealTypeId}`
                : `historical:${group.name.toLowerCase()}`
          }
          group={group}
          label={meal?.label}
          target={meal?.target}
          targetLabel={t('foodSummary.target', { defaultValue: 'Target' })}
          onAdd={
            onAddToMeal &&
            mealTypes.some((meal) => meal.id === group.mealTypeId) &&
            group.mealTypeId
              ? onAddToMeal.bind(null, group.mealTypeId)
              : undefined
          }
          actions={renderMealActions?.(group)}
          goals={goals}
          calorieGoal={calorieGoal}
          onAdjustServing={onAdjustServing}
          onPressMealType={group.entries.length ? onPressMealType : undefined}
          getRowSelection={getRowSelection}
          isFirst={index === 0}
          isLast={index === sections.length - 1}
        />
      ))}
    </View>
  );
};

export default FoodSummary;
