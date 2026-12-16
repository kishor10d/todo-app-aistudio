import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CATEGORY_COLORS,
  PRIORITY_COLORS,
  type ThemePalette,
} from '../theme/colors';
import type {
  Category,
  CategoryColor,
  Priority,
  StatusFilter,
  TodoSummary,
} from '../types';
import { PriorityIcon } from './PriorityBadge';

interface FilterDrawerModalProps {
  visible: boolean;
  theme: ThemePalette;
  statusFilter: StatusFilter;
  priorityFilter: Priority | null;
  categoryFilter: number | 'uncategorized' | null;
  categories: Category[];
  summary: TodoSummary;
  onSelectStatus: (status: StatusFilter) => void;
  onSelectPriority: (priority: Priority | null) => void;
  onSelectCategory: (categoryId: number | 'uncategorized' | null) => void;
  onCreateCategory: (name: string, color: CategoryColor) => void;
  onDeleteCategory: (id: number) => void;
  onClose: () => void;
}

const COLOR_OPTIONS: CategoryColor[] = [
  'blue',
  'emerald',
  'violet',
  'amber',
  'rose',
  'slate',
];

export function FilterDrawerModal({
  visible,
  theme,
  statusFilter,
  priorityFilter,
  categoryFilter,
  categories,
  summary,
  onSelectStatus,
  onSelectPriority,
  onSelectCategory,
  onCreateCategory,
  onDeleteCategory,
  onClose,
}: FilterDrawerModalProps) {
  const [addingCategory, setAddingCategory] = useState(false);
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState<CategoryColor>('blue');
  const [catError, setCatError] = useState<string | null>(null);

  function handleSaveCategory() {
    const trimmed = newName.trim();
    if (!trimmed) {
      setCatError('Enter a category name.');
      return;
    }
    try {
      onCreateCategory(trimmed, newColor);
      setNewName('');
      setNewColor('blue');
      setAddingCategory(false);
      setCatError(null);
    } catch (err) {
      setCatError(err instanceof Error ? err.message : 'Category already exists.');
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: theme.overlay }]}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              Views &amp; Categories
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close filters"
              style={styles.closeBtn}
            >
              <Feather name="x" size={20} color={theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>Views</Text>
            {(
              [
                { key: 'all', label: 'All Tasks', count: summary.total, icon: 'layers' },
                { key: 'active', label: 'Active', count: summary.active, icon: 'circle' },
                {
                  key: 'completed',
                  label: 'Completed',
                  count: summary.completed,
                  icon: 'check-circle',
                },
              ] as const
            ).map((item) => {
              const active = statusFilter === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => {
                    onSelectStatus(item.key);
                    onClose();
                  }}
                  style={[
                    styles.navRow,
                    active && { backgroundColor: theme.activeNavBg },
                  ]}
                >
                  <View style={styles.navLeft}>
                    <Feather
                      name={item.icon}
                      size={16}
                      color={active ? theme.activeNavText : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.navLabel,
                        { color: active ? theme.activeNavText : theme.textPrimary },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.navCount,
                      { color: active ? theme.activeNavText : theme.textSecondary },
                    ]}
                  >
                    {item.count}
                  </Text>
                </Pressable>
              );
            })}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                Priority
              </Text>
              {priorityFilter && (
                <Pressable onPress={() => onSelectPriority(null)}>
                  <Text style={[styles.actionLink, { color: theme.accent }]}>Reset</Text>
                </Pressable>
              )}
            </View>

            {(['high', 'medium', 'low'] as const).map((level) => {
              const active = priorityFilter === level;
              const pColor =
                theme.mode === 'dark'
                  ? PRIORITY_COLORS[level].dark
                  : PRIORITY_COLORS[level].light;
              return (
                <Pressable
                  key={level}
                  onPress={() => {
                    onSelectPriority(active ? null : level);
                    onClose();
                  }}
                  style={[
                    styles.navRow,
                    active && { backgroundColor: theme.activeNavBg },
                  ]}
                >
                  <View style={styles.navLeft}>
                    <PriorityIcon
                      priority={level}
                      color={active ? theme.activeNavText : pColor}
                      size={16}
                    />
                    <Text
                      style={[
                        styles.navLabel,
                        { color: active ? theme.activeNavText : theme.textPrimary },
                      ]}
                    >
                      {PRIORITY_COLORS[level].label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.navCount,
                      { color: active ? theme.activeNavText : theme.textSecondary },
                    ]}
                  >
                    {summary.byPriority[level]}
                  </Text>
                </Pressable>
              );
            })}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
                Categories
              </Text>
              <Pressable
                onPress={() => {
                  setAddingCategory((prev) => !prev);
                  setCatError(null);
                }}
              >
                <Text style={[styles.actionLink, { color: theme.accent }]}>
                  {addingCategory ? 'Cancel' : '+ New'}
                </Text>
              </Pressable>
            </View>

            {addingCategory && (
              <View
                style={[
                  styles.addCatBox,
                  { backgroundColor: theme.background, borderColor: theme.border },
                ]}
              >
                <TextInput
                  value={newName}
                  onChangeText={setNewName}
                  placeholder="Category name"
                  placeholderTextColor={theme.textMuted}
                  maxLength={40}
                  style={[
                    styles.catInput,
                    {
                      color: theme.textPrimary,
                      backgroundColor: theme.surface,
                      borderColor: theme.border,
                    },
                  ]}
                />
                <View style={styles.swatchRow}>
                  <View style={styles.swatches}>
                    {COLOR_OPTIONS.map((c) => {
                      const hex =
                        theme.mode === 'dark'
                          ? CATEGORY_COLORS[c].dark
                          : CATEGORY_COLORS[c].light;
                      const selected = newColor === c;
                      return (
                        <Pressable
                          key={c}
                          onPress={() => setNewColor(c)}
                          style={[
                            styles.swatchBtn,
                            selected && {
                              borderWidth: 2,
                              borderColor: theme.textPrimary,
                            },
                          ]}
                        >
                          <View style={[styles.swatchBox, { backgroundColor: hex }]} />
                        </Pressable>
                      );
                    })}
                  </View>
                  <Pressable
                    onPress={handleSaveCategory}
                    style={[styles.saveCatBtn, { backgroundColor: theme.accent }]}
                  >
                    <Text style={[styles.saveCatText, { color: theme.accentText }]}>
                      Save
                    </Text>
                  </Pressable>
                </View>
                {catError && (
                  <Text style={[styles.errText, { color: theme.danger }]}>
                    {catError}
                  </Text>
                )}
              </View>
            )}

            <Pressable
              onPress={() => {
                onSelectCategory(null);
                onClose();
              }}
              style={[
                styles.navRow,
                categoryFilter === null && { backgroundColor: theme.activeNavBg },
              ]}
            >
              <View style={styles.navLeft}>
                <Feather
                  name="folder"
                  size={16}
                  color={
                    categoryFilter === null ? theme.activeNavText : theme.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color:
                        categoryFilter === null
                          ? theme.activeNavText
                          : theme.textPrimary,
                    },
                  ]}
                >
                  All Categories
                </Text>
              </View>
            </Pressable>

            {categories.map((cat) => {
              const active = categoryFilter === cat.id;
              const hex =
                theme.mode === 'dark'
                  ? CATEGORY_COLORS[cat.color].dark
                  : CATEGORY_COLORS[cat.color].light;
              return (
                <View key={cat.id} style={styles.catRowWrap}>
                  <Pressable
                    onPress={() => {
                      onSelectCategory(active ? null : cat.id);
                      onClose();
                    }}
                    style={[
                      styles.navRow,
                      styles.catMainBtn,
                      active && { backgroundColor: theme.activeNavBg },
                    ]}
                  >
                    <View style={styles.navLeft}>
                      <View style={[styles.swatchBox, { backgroundColor: hex }]} />
                      <Text
                        style={[
                          styles.navLabel,
                          { color: active ? theme.activeNavText : theme.textPrimary },
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.navCount,
                        { color: active ? theme.activeNavText : theme.textSecondary },
                      ]}
                    >
                      {cat.activeCount}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => onDeleteCategory(cat.id)}
                    accessibilityLabel={`Delete category ${cat.name}`}
                    style={styles.deleteCatBtn}
                  >
                    <Feather name="trash-2" size={16} color={theme.textMuted} />
                  </Pressable>
                </View>
              );
            })}

            <Pressable
              onPress={() => {
                onSelectCategory(
                  categoryFilter === 'uncategorized' ? null : 'uncategorized'
                );
                onClose();
              }}
              style={[
                styles.navRow,
                categoryFilter === 'uncategorized' && {
                  backgroundColor: theme.activeNavBg,
                },
              ]}
            >
              <View style={styles.navLeft}>
                <View
                  style={[
                    styles.uncatBox,
                    {
                      borderColor:
                        categoryFilter === 'uncategorized'
                          ? theme.activeNavText
                          : theme.textMuted,
                    },
                  ]}
                />
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color:
                        categoryFilter === 'uncategorized'
                          ? theme.activeNavText
                          : theme.textPrimary,
                    },
                  ]}
                >
                  Uncategorized
                </Text>
              </View>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingHorizontal: 16,
  },
  bodyContent: {
    paddingTop: 12,
    paddingBottom: 28,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    marginBottom: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  actionLink: {
    fontSize: 12,
    fontWeight: '600',
    paddingHorizontal: 8,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 10,
    marginVertical: 2,
  },
  navLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  navCount: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  catRowWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catMainBtn: {
    flex: 1,
  },
  deleteCatBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addCatBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  catInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
  },
  swatchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  swatches: {
    flexDirection: 'row',
    gap: 8,
  },
  swatchBtn: {
    width: 26,
    height: 26,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  uncatBox: {
    width: 12,
    height: 12,
    borderRadius: 3,
    borderWidth: 1.5,
  },
  saveCatBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
  },
  saveCatText: {
    fontSize: 12,
    fontWeight: '600',
  },
  errText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
  },
});
