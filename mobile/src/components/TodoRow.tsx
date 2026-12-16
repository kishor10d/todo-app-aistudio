import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CATEGORY_COLORS, type ThemePalette } from '../theme/colors';
import type { Todo } from '../types';
import { PriorityIndicator } from './PriorityBadge';

interface TodoRowProps {
  todo: Todo;
  todayIso: string;
  theme: ThemePalette;
  onToggleComplete: (todo: Todo) => void;
  onEdit: (todo: Todo) => void;
  onDelete: (id: number) => void;
}

function formatDueDate(
  isoDate: string,
  todayIso: string,
  completed: boolean
): { label: string; overdue: boolean } {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);
  const formatted = dateObj.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });

  if (!completed && isoDate < todayIso) {
    return { label: `Overdue · ${formatted}`, overdue: true };
  }
  if (isoDate === todayIso) {
    return { label: 'Today', overdue: false };
  }
  return { label: formatted, overdue: false };
}

export function TodoRow({
  todo,
  todayIso,
  theme,
  onToggleComplete,
  onEdit,
  onDelete,
}: TodoRowProps) {
  const dueInfo = todo.dueDate
    ? formatDueDate(todo.dueDate, todayIso, todo.completed)
    : null;

  const categoryColorHex = todo.categoryColor
    ? theme.mode === 'dark'
      ? CATEGORY_COLORS[todo.categoryColor].dark
      : CATEGORY_COLORS[todo.categoryColor].light
    : null;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.surface,
          borderBottomColor: theme.divider,
        },
      ]}
    >
      <Pressable
        onPress={() => onToggleComplete(todo)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: todo.completed }}
        accessibilityLabel={
          todo.completed
            ? `Mark ${todo.title} as active`
            : `Mark ${todo.title} as completed`
        }
        style={styles.checkboxHitArea}
      >
        <View
          style={[
            styles.checkbox,
            {
              borderColor: todo.completed ? theme.accent : theme.checkboxBorder,
              backgroundColor: todo.completed ? theme.accent : 'transparent',
            },
          ]}
        >
          {todo.completed && <Feather name="check" size={14} color={theme.accentText} />}
        </View>
      </Pressable>

      <Pressable
        onPress={() => onEdit(todo)}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${todo.title}`}
        style={styles.content}
      >
        <Text
          style={[
            styles.title,
            {
              color: todo.completed ? theme.textMuted : theme.textPrimary,
              textDecorationLine: todo.completed ? 'line-through' : 'none',
            },
          ]}
        >
          {todo.title}
        </Text>

        {todo.notes.length > 0 && (
          <Text
            numberOfLines={2}
            style={[
              styles.notes,
              { color: todo.completed ? theme.textMuted : theme.textSecondary },
            ]}
          >
            {todo.notes}
          </Text>
        )}

        <View style={styles.metaRow}>
          <PriorityIndicator priority={todo.priority} theme={theme} />

          <Text style={[styles.dot, { color: theme.textMuted }]}>·</Text>

          {todo.categoryName && categoryColorHex ? (
            <View style={styles.categoryWrap}>
              <View
                style={[styles.categorySquare, { backgroundColor: categoryColorHex }]}
              />
              <Text style={[styles.metaText, { color: theme.textSecondary }]}>
                {todo.categoryName}
              </Text>
            </View>
          ) : (
            <Text style={[styles.metaText, { color: theme.textMuted }]}>
              Uncategorized
            </Text>
          )}

          {dueInfo && (
            <>
              <Text style={[styles.dot, { color: theme.textMuted }]}>·</Text>
              <View style={styles.dueWrap}>
                <Feather
                  name="calendar"
                  size={12}
                  color={dueInfo.overdue ? theme.danger : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.metaText,
                    {
                      color: dueInfo.overdue ? theme.danger : theme.textSecondary,
                      fontWeight: dueInfo.overdue ? '600' : '400',
                    },
                  ]}
                >
                  {dueInfo.label}
                </Text>
              </View>
            </>
          )}
        </View>
      </Pressable>

      <Pressable
        onPress={() => onDelete(todo.id)}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${todo.title}`}
        style={styles.deleteButton}
      >
        <Feather name="trash-2" size={17} color={theme.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  checkboxHitArea: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -6,
    marginLeft: -4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingTop: 2,
    paddingRight: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '500',
    lineHeight: 21,
  },
  notes: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  dot: {
    fontSize: 12,
  },
  categoryWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categorySquare: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  dueWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  deleteButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -4,
  },
});
