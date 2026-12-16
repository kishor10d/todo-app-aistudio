import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CATEGORY_COLORS,
  PRIORITY_COLORS,
  type ThemePalette,
} from '../theme/colors';
import type { Category, Priority, Todo } from '../types';
import { PriorityIcon } from './PriorityBadge';

interface TaskFormModalProps {
  visible: boolean;
  editingTodo: Todo | null;
  categories: Category[];
  defaultCategoryId: number | null;
  defaultPriority: Priority;
  theme: ThemePalette;
  onClose: () => void;
  onSubmit: (payload: {
    id?: number;
    title: string;
    notes: string;
    priority: Priority;
    categoryId: number | null;
    dueDate: string | null;
    completed?: boolean;
  }) => void;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function offsetDateIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function TaskFormModal({
  visible,
  editingTodo,
  categories,
  defaultCategoryId,
  defaultPriority,
  theme,
  onClose,
  onSubmit,
}: TaskFormModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [dueDate, setDueDate] = useState('');
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    if (editingTodo) {
      setTitle(editingTodo.title);
      setNotes(editingTodo.notes);
      setPriority(editingTodo.priority);
      setCategoryId(editingTodo.categoryId);
      setDueDate(editingTodo.dueDate ?? '');
      setCompleted(editingTodo.completed);
    } else {
      setTitle('');
      setNotes('');
      setPriority(defaultPriority);
      setCategoryId(defaultCategoryId);
      setDueDate('');
      setCompleted(false);
    }
    setError(null);
  }, [visible, editingTodo, defaultCategoryId, defaultPriority]);

  function handleSave() {
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Enter a task title.');
      return;
    }

    const trimmedDate = dueDate.trim();
    if (trimmedDate.length > 0 && !ISO_DATE_RE.test(trimmedDate)) {
      setError('Due date must use YYYY-MM-DD format.');
      return;
    }

    onSubmit({
      id: editingTodo?.id,
      title: trimmed,
      notes: notes.trim(),
      priority,
      categoryId,
      dueDate: trimmedDate.length > 0 ? trimmedDate : null,
      completed: editingTodo ? completed : undefined,
    });
    onClose();
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.overlay, { backgroundColor: theme.overlay }]}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={[styles.header, { borderBottomColor: theme.border }]}>
            <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
              {editingTodo ? 'Edit Task' : 'New Task'}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close task form"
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
            <Text style={[styles.label, { color: theme.textSecondary }]}>Title</Text>
            <TextInput
              value={title}
              onChangeText={(val) => {
                setTitle(val);
                if (error) setError(null);
              }}
              placeholder="What needs to get done?"
              placeholderTextColor={theme.textMuted}
              maxLength={160}
              autoFocus={!editingTodo}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Notes</Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Optional context or checklist details"
              placeholderTextColor={theme.textMuted}
              maxLength={1000}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={[
                styles.input,
                styles.textArea,
                {
                  color: theme.textPrimary,
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                },
              ]}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>Priority</Text>
            <View
              style={[
                styles.segmentedWrap,
                { backgroundColor: theme.surfaceMuted },
              ]}
            >
              {(['high', 'medium', 'low'] as const).map((level) => {
                const selected = priority === level;
                const pColor =
                  theme.mode === 'dark'
                    ? PRIORITY_COLORS[level].dark
                    : PRIORITY_COLORS[level].light;
                return (
                  <Pressable
                    key={level}
                    onPress={() => setPriority(level)}
                    style={[
                      styles.segmentedBtn,
                      selected && { backgroundColor: theme.surface },
                    ]}
                  >
                    <PriorityIcon
                      priority={level}
                      color={selected ? pColor : theme.textSecondary}
                    />
                    <Text
                      style={[
                        styles.segmentedText,
                        { color: selected ? pColor : theme.textSecondary },
                      ]}
                    >
                      {PRIORITY_COLORS[level].label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>Category</Text>
            <View style={styles.categoryGrid}>
              <Pressable
                onPress={() => setCategoryId(null)}
                style={[
                  styles.categoryBtn,
                  {
                    borderColor: categoryId === null ? theme.accent : theme.border,
                    backgroundColor:
                      categoryId === null ? theme.surfaceMuted : theme.background,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.categoryBtnText,
                    {
                      color:
                        categoryId === null ? theme.textPrimary : theme.textSecondary,
                    },
                  ]}
                >
                  Uncategorized
                </Text>
              </Pressable>

              {categories.map((cat) => {
                const selected = categoryId === cat.id;
                const swatch =
                  theme.mode === 'dark'
                    ? CATEGORY_COLORS[cat.color].dark
                    : CATEGORY_COLORS[cat.color].light;
                return (
                  <Pressable
                    key={cat.id}
                    onPress={() => setCategoryId(cat.id)}
                    style={[
                      styles.categoryBtn,
                      {
                        borderColor: selected ? theme.accent : theme.border,
                        backgroundColor: selected
                          ? theme.surfaceMuted
                          : theme.background,
                      },
                    ]}
                  >
                    <View style={[styles.swatch, { backgroundColor: swatch }]} />
                    <Text
                      style={[
                        styles.categoryBtnText,
                        { color: selected ? theme.textPrimary : theme.textSecondary },
                      ]}
                    >
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              Due Date (YYYY-MM-DD)
            </Text>
            <View style={styles.datePresetsRow}>
              <Pressable
                onPress={() => setDueDate(offsetDateIso(0))}
                style={[
                  styles.presetBtn,
                  { borderColor: theme.border, backgroundColor: theme.background },
                ]}
              >
                <Text style={[styles.presetText, { color: theme.textSecondary }]}>
                  Today
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setDueDate(offsetDateIso(1))}
                style={[
                  styles.presetBtn,
                  { borderColor: theme.border, backgroundColor: theme.background },
                ]}
              >
                <Text style={[styles.presetText, { color: theme.textSecondary }]}>
                  Tomorrow
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setDueDate(offsetDateIso(7))}
                style={[
                  styles.presetBtn,
                  { borderColor: theme.border, backgroundColor: theme.background },
                ]}
              >
                <Text style={[styles.presetText, { color: theme.textSecondary }]}>
                  +7 Days
                </Text>
              </Pressable>
              {dueDate.length > 0 && (
                <Pressable
                  onPress={() => setDueDate('')}
                  style={[
                    styles.presetBtn,
                    { borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                >
                  <Text style={[styles.presetText, { color: theme.danger }]}>Clear</Text>
                </Pressable>
              )}
            </View>

            <TextInput
              value={dueDate}
              onChangeText={(val) => {
                setDueDate(val);
                if (error) setError(null);
              }}
              placeholder="e.g. 2026-12-20"
              placeholderTextColor={theme.textMuted}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              style={[
                styles.input,
                {
                  color: theme.textPrimary,
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  fontVariant: ['tabular-nums'],
                },
              ]}
            />

            {editingTodo && (
              <View style={styles.completedRow}>
                <Text style={[styles.completedLabel, { color: theme.textPrimary }]}>
                  Completed
                </Text>
                <Switch
                  value={completed}
                  onValueChange={setCompleted}
                  trackColor={{ false: theme.border, true: theme.accent }}
                  thumbColor={theme.surface}
                />
              </View>
            )}

            {error && (
              <Text style={[styles.errorText, { color: theme.danger }]}>{error}</Text>
            )}
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: theme.border }]}>
            <Pressable
              onPress={onClose}
              style={[
                styles.footerBtn,
                {
                  borderWidth: 1,
                  borderColor: theme.border,
                  backgroundColor: theme.surface,
                },
              ]}
            >
              <Text style={[styles.footerBtnText, { color: theme.textSecondary }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              onPress={handleSave}
              style={[styles.footerBtn, { backgroundColor: theme.accent }]}
            >
              <Text style={[styles.footerBtnText, { color: theme.accentText }]}>
                {editingTodo ? 'Save Changes' : 'Add Task'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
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
    maxHeight: '88%',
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
    paddingHorizontal: 20,
  },
  bodyContent: {
    paddingTop: 14,
    paddingBottom: 20,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  textArea: {
    minHeight: 76,
  },
  segmentedWrap: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 4,
    gap: 4,
  },
  segmentedBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 8,
  },
  segmentedText: {
    fontSize: 13,
    fontWeight: '600',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  categoryBtnText: {
    fontSize: 13,
    fontWeight: '500',
  },
  datePresetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  presetBtn: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '600',
  },
  completedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  completedLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  errorText: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
  },
  footerBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
