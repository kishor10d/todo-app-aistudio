import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PRIORITY_COLORS, type ThemePalette } from '../theme/colors';
import type { Priority } from '../types';

export function PriorityIcon({
  priority,
  color,
  size = 13,
}: {
  priority: Priority;
  color: string;
  size?: number;
}) {
  const iconName =
    priority === 'high' ? 'arrow-up' : priority === 'medium' ? 'minus' : 'arrow-down';
  return <Feather name={iconName} size={size} color={color} />;
}

export function PriorityIndicator({
  priority,
  theme,
}: {
  priority: Priority;
  theme: ThemePalette;
}) {
  const meta = PRIORITY_COLORS[priority];
  const color = theme.mode === 'dark' ? meta.dark : meta.light;

  return (
    <View style={styles.row}>
      <PriorityIcon priority={priority} color={color} />
      <Text style={[styles.label, { color }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
});
