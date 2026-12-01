import { describe, it, expect } from 'vitest';
import {
  FOOD_PROVIDER_TYPES,
  getFoodProviderMetadata,
} from '@workspace/shared';
import { getFoodProviderAdapter } from '../integrations/foodProviders/registry.js';

describe('foodProviderRegistry', () => {
  it('has an adapter for each provider without a dedicated integration path', () => {
    for (const type of FOOD_PROVIDER_TYPES) {
      const adapter = getFoodProviderAdapter(type);
      if (['grocy', 'boohee', 'china-food-composition'].includes(type)) {
        expect(adapter).toBeUndefined();
        continue;
      }
      expect(
        adapter,
        `Adapter missing for provider type: ${type}`
      ).toBeDefined();
      expect(typeof adapter?.search).toBe('function');
      expect(typeof adapter?.getDetails).toBe('function');
    }
  });

  it('has complete metadata for every FOOD_PROVIDER_TYPES entry', () => {
    for (const type of FOOD_PROVIDER_TYPES) {
      const meta = getFoodProviderMetadata(type);
      expect(meta, `Metadata missing for provider type: ${type}`).toBeDefined();
      expect(meta!.id).toBe(type);
      expect(typeof meta!.displayName).toBe('string');
      expect(typeof meta!.shortName).toBe('string');
      expect(meta!.credentials).toBeDefined();
      expect([
        'none',
        'api_key',
        'app_id_and_key',
        'base_url_and_key',
        'custom',
      ]).toContain(meta!.credentials);
    }
  });

  it('getFoodProviderAdapter returns adapter for known types and undefined for unknown', () => {
    expect(getFoodProviderAdapter('openfoodfacts')).toBeDefined();
    expect(getFoodProviderAdapter('unknown_xyz')).toBeUndefined();
    expect(getFoodProviderAdapter(null)).toBeUndefined();
    expect(getFoodProviderAdapter(undefined)).toBeUndefined();
  });
});
