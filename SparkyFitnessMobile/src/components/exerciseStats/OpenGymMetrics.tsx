import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  type openGymFatigueRows,
  type ExerciseDashboardSummary,
} from '@workspace/shared';
import { localizeExerciseTaxonomyValue } from '../../localization/exerciseTaxonomy';

export default function OpenGymMetrics({
  rows,
  records,
}: {
  rows: ReturnType<typeof openGymFatigueRows>;
  records: ExerciseDashboardSummary['openGymRecords'];
}) {
  const { t } = useTranslation();
  if (!rows.length && !records?.length) return null;
  return (
    <View className="bg-surface rounded-xl p-4 mb-3 gap-2">
      {rows.length > 0 && (
        <Text className="text-text-primary font-bold">
          {t('sparkyGym.fatigue', {
            defaultValue: 'Current muscle fatigue · openGym',
          })}
        </Text>
      )}
      {rows.map(({ muscle, percent }) => (
        <View key={muscle} className="flex-row justify-between gap-3">
          <Text className="text-text-secondary flex-1">
            {localizeExerciseTaxonomyValue(t, 'muscle', muscle)}
          </Text>
          <Text className="text-text-primary">{percent}%</Text>
        </View>
      ))}
      {!!records?.length && (
        <Text className="text-text-primary font-bold">
          {t('sparkyGym.records', {
            defaultValue: 'Personal records · openGym',
          })}
        </Text>
      )}
      {records?.map((r, i) => (
        <Text key={i} className="text-text-secondary">
          {r.date} · {r.name} · {r.weight ? 'PR' : 'e1RM'}
        </Text>
      ))}
    </View>
  );
}
