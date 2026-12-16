import { Feather } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { FilterDrawerModal } from './src/components/FilterDrawerModal';
import { TaskFormModal } from './src/components/TaskFormModal';
import { TodoRow } from './src/components/TodoRow';
import {
  clearCompletedTodos,
  createCategory,
  createTodo,
  deleteCategory,
  deleteTodo,
  getTodoSummary,
  listCategories,
  listTodos,
  updateTodo,
} from './src/db/sqlite';
import { DARK_THEME, LIGHT_THEME, PRIORITY_COLORS } from './src/theme/colors';
import type {
  Category,
  CategoryColor,
  Priority,
  SortOrder,
  StatusFilter,
  ThemeMode,
  Todo,
  TodoSummary,
} from './src/types';

const THEME_STORAGE_KEY = 'cadence-theme-mode';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function CadenceApp() {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState<ThemeMode>(
    systemScheme === 'dark' ? 'dark' : 'light'
  );

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<Priority | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<
    number | 'uncategorized' | null
  >(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('priority');

  const [todos, setTodos] = useState<Todo[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [summary, setSummary] = useState<TodoSummary>({
    total: 0,
    active: 0,
    completed: 0,
    byPriority: { high: 0, medium: 0, low: 0 },
  });

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTodo, setEditingTodo] = useState<Todo | null>(null);

  const theme = themeMode === 'dark' ? DARK_THEME : LIGHT_THEME;
  const todayIso = useMemo(() => getTodayIso(), []);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark') {
          setThemeMode(saved);
        }
      })
      .catch(() => {});
  }, []);

  function toggleTheme() {
    const next: ThemeMode = themeMode === 'dark' ? 'light' : 'dark';
    setThemeMode(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
  }

  const refreshData = useCallback(() => {
    setTodos(
      listTodos({
        status: statusFilter,
        categoryId: categoryFilter,
        priority: priorityFilter,
        search: searchQuery,
        sort: sortOrder,
      })
    );
    setCategories(listCategories());
    setSummary(getTodoSummary());
  }, [statusFilter, categoryFilter, priorityFilter, searchQuery, sortOrder]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  function cycleSortOrder() {
    const next: SortOrder =
      sortOrder === 'priority'
        ? 'due_date'
        : sortOrder === 'due_date'
        ? 'newest'
        : 'priority';
    setSortOrder(next);
  }

  function handleSaveTask(payload: {
    id?: number;
    title: string;
    notes: string;
    priority: Priority;
    categoryId: number | null;
    dueDate: string | null;
    completed?: boolean;
  }) {
    if (payload.id !== undefined) {
      updateTodo(payload.id, {
        title: payload.title,
        notes: payload.notes,
        priority: payload.priority,
        categoryId: payload.categoryId,
        dueDate: payload.dueDate,
        completed: payload.completed,
      });
    } else {
      createTodo({
        title: payload.title,
        notes: payload.notes,
        priority: payload.priority,
        categoryId: payload.categoryId,
        dueDate: payload.dueDate,
      });
    }
    refreshData();
  }

  function handleToggleComplete(todo: Todo) {
    updateTodo(todo.id, { completed: !todo.completed });
    refreshData();
  }

  function handleDeleteTodo(id: number) {
    deleteTodo(id);
    refreshData();
  }

  function handleCreateCategory(name: string, color: CategoryColor) {
    createCategory(name, color);
    refreshData();
  }

  function handleDeleteCategory(id: number) {
    deleteCategory(id);
    if (categoryFilter === id) {
      setCategoryFilter(null);
    }
    refreshData();
  }

  function handleClearCompleted() {
    clearCompletedTodos();
    refreshData();
  }

  function resetFilters() {
    setStatusFilter('all');
    setPriorityFilter(null);
    setCategoryFilter(null);
    setSearchQuery('');
  }

  const hasFilters =
    statusFilter !== 'all' ||
    priorityFilter !== null ||
    categoryFilter !== null ||
    searchQuery.trim().length > 0;

  const activeCategory =
    typeof categoryFilter === 'number'
      ? categories.find((c) => c.id === categoryFilter) ?? null
      : null;

  const headerBreadcrumb = useMemo(() => {
    const base =
      statusFilter === 'active'
        ? 'Active'
        : statusFilter === 'completed'
        ? 'Completed'
        : 'All Tasks';
    if (categoryFilter === 'uncategorized') return `${base} / Uncategorized`;
    if (activeCategory) return `${base} / ${activeCategory.name}`;
    if (priorityFilter) return `${base} / ${PRIORITY_COLORS[priorityFilter].label}`;
    return base;
  }, [statusFilter, categoryFilter, activeCategory, priorityFilter]);

  const sortLabel =
    sortOrder === 'priority'
      ? 'Priority'
      : sortOrder === 'due_date'
      ? 'Due Date'
      : 'Newest';

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}
    >
      <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />

      <View
        style={[
          styles.topBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <Pressable
          onPress={() => setDrawerOpen(true)}
          accessibilityLabel="Open views and categories"
          style={styles.iconBtn}
        >
          <Feather name="menu" size={20} color={theme.textPrimary} />
        </Pressable>

        <View style={styles.titleWrap}>
          <Text numberOfLines={1} style={[styles.topTitle, { color: theme.textPrimary }]}>
            <Text style={{ color: theme.textMuted }}>Tasks / </Text>
            {headerBreadcrumb}
          </Text>
        </View>

        <Pressable
          onPress={toggleTheme}
          accessibilityLabel={
            themeMode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          style={[
            styles.themeBtn,
            { borderColor: theme.border, backgroundColor: theme.background },
          ]}
        >
          <Feather
            name={themeMode === 'dark' ? 'sun' : 'moon'}
            size={16}
            color={themeMode === 'dark' ? '#FBBF24' : theme.textSecondary}
          />
          <Text style={[styles.themeBtnText, { color: theme.textPrimary }]}>
            {themeMode === 'dark' ? 'Light' : 'Dark'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.toolbar}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Feather name="search" size={16} color={theme.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks..."
            placeholderTextColor={theme.textMuted}
            style={[styles.searchInput, { color: theme.textPrimary }]}
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery('')}
              accessibilityLabel="Clear search"
            >
              <Feather name="x" size={16} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={cycleSortOrder}
          accessibilityLabel="Change sort order"
          style={[
            styles.sortBtn,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Feather name="sliders" size={14} color={theme.textSecondary} />
          <Text style={[styles.sortText, { color: theme.textPrimary }]}>
            {sortLabel}
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.listCard,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <FlatList
          data={todos}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <TodoRow
              todo={item}
              todayIso={todayIso}
              theme={theme}
              onToggleComplete={handleToggleComplete}
              onEdit={(todo) => {
                setEditingTodo(todo);
                setTaskModalOpen(true);
              }}
              onDelete={handleDeleteTodo}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {hasFilters ? 'No matching tasks' : 'No tasks yet'}
              </Text>
              <Text style={[styles.emptyDesc, { color: theme.textSecondary }]}>
                {hasFilters
                  ? 'Reset your search, category, or priority filter to view tasks.'
                  : 'Tap the + button below to add your first task.'}
              </Text>
              {hasFilters && (
                <Pressable
                  onPress={resetFilters}
                  style={[
                    styles.resetBtn,
                    { borderColor: theme.border, backgroundColor: theme.background },
                  ]}
                >
                  <Text style={[styles.resetBtnText, { color: theme.textPrimary }]}>
                    Reset Filters
                  </Text>
                </Pressable>
              )}
            </View>
          }
        />
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerStats, { color: theme.textSecondary }]}>
          {summary.active} active · {summary.completed} completed
        </Text>
        {summary.completed > 0 && (
          <Pressable onPress={handleClearCompleted}>
            <Text style={[styles.clearText, { color: theme.danger }]}>
              Clear completed
            </Text>
          </Pressable>
        )}
      </View>

      <Pressable
        onPress={() => {
          setEditingTodo(null);
          setTaskModalOpen(true);
        }}
        accessibilityLabel="Add new task"
        style={[styles.fab, { backgroundColor: theme.accent }]}
      >
        <Feather name="plus" size={24} color={theme.accentText} />
      </Pressable>

      <FilterDrawerModal
        visible={drawerOpen}
        theme={theme}
        statusFilter={statusFilter}
        priorityFilter={priorityFilter}
        categoryFilter={categoryFilter}
        categories={categories}
        summary={summary}
        onSelectStatus={setStatusFilter}
        onSelectPriority={setPriorityFilter}
        onSelectCategory={setCategoryFilter}
        onCreateCategory={handleCreateCategory}
        onDeleteCategory={handleDeleteCategory}
        onClose={() => setDrawerOpen(false)}
      />

      <TaskFormModal
        visible={taskModalOpen}
        editingTodo={editingTodo}
        categories={categories}
        defaultCategoryId={typeof categoryFilter === 'number' ? categoryFilter : null}
        defaultPriority={priorityFilter ?? 'medium'}
        theme={theme}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTodo(null);
        }}
        onSubmit={handleSaveTask}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <CadenceApp />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleWrap: {
    flex: 1,
  },
  topTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  themeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
  },
  themeBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 12,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 42,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: 10,
  },
  sortText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listCard: {
    flex: 1,
    marginHorizontal: 16,
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  emptyBox: {
    paddingVertical: 48,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyDesc: {
    marginTop: 6,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  resetBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    paddingRight: 88,
  },
  footerStats: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  clearText: {
    fontSize: 12,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
});
