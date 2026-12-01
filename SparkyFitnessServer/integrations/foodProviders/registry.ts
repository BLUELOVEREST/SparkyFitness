import type { FoodProviderType } from '@workspace/shared';
import type { FoodProviderAdapter } from './types.js';
import {
  legacyOpenFoodFactsAdapter,
  legacyUsdaAdapter,
  legacyFatSecretAdapter,
  legacyMealieAdapter,
  legacyTandoorAdapter,
  legacyNorishAdapter,
  legacyYazioAdapter,
  legacySwissFoodAdapter,
  legacyCanadianNutrientFileAdapter,
  legacyLivsmedelsverketAdapter,
} from './legacyAdapters.js';
import { cooktoolAdapter } from '../cooktool/cooktoolService.js';
import { nutrientGraphAdapter } from '../nutrientgraph/nutrientGraphService.js';
import { foodInfoAdapter } from '../foodinfo/foodInfoService.js';

// These sources use the dedicated search/detail paths for Grocy linking.
type AdapterProviderType = Exclude<
  FoodProviderType,
  'grocy' | 'boohee' | 'china-food-composition'
>;

export const FOOD_PROVIDER_ADAPTERS: Record<
  AdapterProviderType,
  FoodProviderAdapter
> = {
  openfoodfacts: legacyOpenFoodFactsAdapter,
  usda: legacyUsdaAdapter,
  fatsecret: legacyFatSecretAdapter,
  mealie: legacyMealieAdapter,
  tandoor: legacyTandoorAdapter,
  yazio: legacyYazioAdapter,
  norish: legacyNorishAdapter,
  swissfood: legacySwissFoodAdapter,
  'canadian-nutrient-file': legacyCanadianNutrientFileAdapter,
  livsmedelsverket: legacyLivsmedelsverketAdapter,
  cooktool: cooktoolAdapter,
  nutrientgraph: nutrientGraphAdapter,
  'food-info': foodInfoAdapter,
};

export function getFoodProviderAdapter(
  providerType: string | null | undefined
): FoodProviderAdapter | undefined {
  if (!providerType || !Object.hasOwn(FOOD_PROVIDER_ADAPTERS, providerType)) {
    return undefined;
  }
  return FOOD_PROVIDER_ADAPTERS[providerType as AdapterProviderType];
}
