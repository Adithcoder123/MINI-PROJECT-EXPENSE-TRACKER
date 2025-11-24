// screens/HomeScreen.js
import React, { useState, useEffect, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    FlatList,
    StyleSheet,
    Alert,
    ScrollView,
    Animated,
    ActivityIndicator,
    Modal,
    StatusBar,
} from 'react-native';
import { signOutUser } from '../firebase/auth.js';
import { addExpense, getExpenses, deleteExpense, updateExpense } from '../firebase/firestore.js';
import { LinearGradient } from 'expo-linear-gradient';
import { Picker } from '@react-native-picker/picker';
import * as Haptics from 'expo-haptics';
import { PieChart, LineChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';

const screenWidth = Dimensions.get('window').width;

const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Bills', 'Shopping', 'Entertainment', 'Others'];

const CATEGORY_COLORS = {
    Food: '#FF6384',
    Transport: '#36A2EB',
    Bills: '#FFCE56',
    Shopping: '#4BC0C0',
    Entertainment: '#9966FF',
    Others: '#FF9F40',
};

export default function HomeScreen({ navigation }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [category, setCategory] = useState('Food');
    const [expenses, setExpenses] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filterCategory, setFilterCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [editingExpense, setEditingExpense] = useState(null);
    const [showEditModal, setShowEditModal] = useState(false);

    // Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;

    async function handleAddExpense() {
        // Input Validation
        if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
            Alert.alert('Error', 'Please enter a valid positive amount.');
            return;
        }

        const newExpense = {
            amount: parseFloat(amount),
            note: note || '',
            category: category,
            date: Date.now(),
        };

        // Optimistic Update
        const tempId = 'temp_' + Date.now();
        const optimisticExpense = { ...newExpense, id: tempId };
        setExpenses(prev => [optimisticExpense, ...prev]);

        try {
            await addExpense(newExpense);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setAmount('');
            setNote('');
            setCategory('Food');
            loadExpenses();
        } catch (error) {
            // Remove optimistic update on error
            setExpenses(prev => prev.filter(e => e.id !== tempId));
            Alert.alert('Error', error.message);
        }
    }

    async function handleUpdateExpense() {
        if (!editingExpense) return;

        if (!editingExpense.amount || isNaN(editingExpense.amount) || parseFloat(editingExpense.amount) <= 0) {
            Alert.alert('Error', 'Please enter a valid positive amount.');
            return;
        }

        try {
            await updateExpense(editingExpense.id, {
                amount: parseFloat(editingExpense.amount),
                note: editingExpense.note,
                category: editingExpense.category,
            });
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setShowEditModal(false);
            setEditingExpense(null);
            loadExpenses();
            Alert.alert('Success', '✅ Expense updated!');
        } catch (error) {
            Alert.alert('Error', error.message);
        }
    }

    async function loadExpenses() {
        try {
            setLoading(true);
            const data = await getExpenses();
            setExpenses(data);
        } catch (error) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    }

    async function handleDeleteExpense(id) {
        try {
            await deleteExpense(id);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
            loadExpenses();
        } catch (error) {
            Alert.alert('Error', error.message);
        }
    }

    async function handleSignOut() {
        await signOutUser();
    }

    useEffect(() => {
        loadExpenses();

        // Entrance animation
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(slideAnim, {
                toValue: 0,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    const formatDate = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    // Filter expenses
    const filteredExpenses = expenses.filter(exp => {
        const matchesCategory = filterCategory === 'All' || exp.category === filterCategory;
        const matchesSearch = exp.note?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            exp.amount.toString().includes(searchQuery);
        return matchesCategory && matchesSearch;
    });

    // Prepare Pie Chart Data
    const getCategoryData = () => {
        const categoryTotals = {};
        expenses.forEach(exp => {
            const cat = exp.category || 'Others';
            categoryTotals[cat] = (categoryTotals[cat] || 0) + exp.amount;
        });

        return Object.keys(categoryTotals).map(cat => ({
            name: cat,
            amount: categoryTotals[cat],
            color: CATEGORY_COLORS[cat] || '#FF9F40',
            legendFontColor: '#000',
            legendFontSize: 13,
        }));
    };

    // Prepare Line Chart Data (Last 7 Days)
    const getWeeklyData = () => {
        const last7Days = [];
        const today = new Date();

        for (let i = 6; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(date.getDate() - i);
            date.setHours(0, 0, 0, 0);
            last7Days.push({
                date: date,
                label: date.getDate() + '/' + (date.getMonth() + 1),
                total: 0
            });
        }

        expenses.forEach(exp => {
            const expDate = new Date(exp.date);
            expDate.setHours(0, 0, 0, 0);

            last7Days.forEach(day => {
                if (day.date.getTime() === expDate.getTime()) {
                    day.total += exp.amount;
                }
            });
        });

        return {
            labels: last7Days.map(d => d.label),
            datasets: [{
                data: last7Days.map(d => d.total || 0)
            }]
        };
    };

    const pieChartData = getCategoryData();
    const lineChartData = getWeeklyData();

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#667eea" />
            <LinearGradient
                colors={['#667eea', '#764ba2', '#f093fb']}
                style={styles.backgroundGradient}
            >
                <ScrollView
                    style={styles.scrollView}
                    contentContainerStyle={styles.scrollContent}
                    showsVerticalScrollIndicator={false}
                >
                    <Animated.View
                        style={[
                            styles.animatedContainer,
                            {
                                opacity: fadeAnim,
                                transform: [{ translateY: slideAnim }]
                            }
                        ]}
                    >
                        {/* Header */}
                        <View style={styles.header}>
                            <View style={styles.headerContent}>
                                <View>
                                    <Text style={styles.greeting}>Hello! 👋</Text>
                                    <Text style={styles.headerTitle}>Expense Tracker</Text>
                                </View>
                                <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
                                    <Text style={styles.signOutText}>🚪</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.totalCard}>
                                <Text style={styles.totalLabel}>Total Expenses</Text>
                                <Text style={styles.totalAmount}>₹{totalExpenses.toFixed(2)}</Text>
                                <Text style={styles.expenseCount}>
                                    {expenses.length} {expenses.length === 1 ? 'expense' : 'expenses'} recorded
                                </Text>
                            </View>
                        </View>

                        {/* Toggle Buttons */}
                        <View style={styles.tabContainer}>
                            <TouchableOpacity
                                style={[styles.tab, !showHistory && styles.activeTab]}
                                onPress={() => setShowHistory(false)}
                            >
                                <Text style={[styles.tabText, !showHistory && styles.activeTabText]}>
                                    ➕ Add
                                </Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                                style={[styles.tab, showHistory && styles.activeTab]}
                                onPress={() => setShowHistory(true)}
                            >
                                <Text style={[styles.tabText, showHistory && styles.activeTabText]}>
                                    📜 History
                                </Text>
                            </TouchableOpacity>
                        </View>

                        {loading ? (
                            <View style={styles.loadingContainer}>
                                <ActivityIndicator size="large" color="#fff" />
                                <Text style={styles.loadingText}>Loading expenses...</Text>
                            </View>
                        ) : !showHistory ? (
                            // Add Expense View
                            <View style={styles.addExpenseContainer}>
                                <View style={styles.card}>
                                    <Text style={styles.cardTitle}>Add New Expense</Text>

                                    <View style={styles.inputWrapper}>
                                        <Text style={styles.inputLabel}>💵 Amount</Text>
                                        <TextInput
                                            placeholder="Enter amount"
                                            placeholderTextColor="#999"
                                            keyboardType="numeric"
                                            value={amount}
                                            onChangeText={setAmount}
                                            style={styles.input}
                                        />
                                    </View>

                                    <View style={styles.inputWrapper}>
                                        <Text style={styles.inputLabel}>🏷️ Category</Text>
                                        <View style={styles.pickerContainer}>
                                            <Picker
                                                selectedValue={category}
                                                onValueChange={(itemValue) => setCategory(itemValue)}
                                                style={styles.picker}
                                            >
                                                {EXPENSE_CATEGORIES.map((cat) => (
                                                    <Picker.Item label={cat} value={cat} key={cat} />
                                                ))}
                                            </Picker>
                                        </View>
                                    </View>

                                    <View style={styles.inputWrapper}>
                                        <Text style={styles.inputLabel}>📝 Note (Optional)</Text>
                                        <TextInput
                                            placeholder="What did you spend on?"
                                            placeholderTextColor="#999"
                                            value={note}
                                            onChangeText={setNote}
                                            style={[styles.input, styles.textArea]}
                                            multiline
                                            numberOfLines={3}
                                        />
                                    </View>

                                    <TouchableOpacity style={styles.addButton} onPress={handleAddExpense}>
                                        <Text style={styles.addButtonText}>➕ Add Expense</Text>
                                    </TouchableOpacity>
                                </View>

                                {/* Charts Section */}
                                {expenses.length > 0 && (
                                    <>
                                        <View style={styles.statsCard}>
                                            <Text style={styles.statsTitle}>📊 Spending by Category</Text>
                                            <PieChart
                                                data={pieChartData}
                                                width={screenWidth - 80}
                                                height={200}
                                                chartConfig={{
                                                    color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                                                }}
                                                accessor="amount"
                                                backgroundColor="transparent"
                                                paddingLeft="15"
                                                absolute
                                            />
                                        </View>

                                        <View style={styles.statsCard}>
                                            <Text style={styles.statsTitle}>📈 Last 7 Days Trend</Text>
                                            <LineChart
                                                data={lineChartData}
                                                width={screenWidth - 80}
                                                height={200}
                                                chartConfig={{
                                                    backgroundColor: '#667eea',
                                                    backgroundGradientFrom: '#667eea',
                                                    backgroundGradientTo: '#764ba2',
                                                    decimalPlaces: 0,
                                                    color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                                                    labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                                                    style: {
                                                        borderRadius: 16,
                                                    },
                                                    propsForDots: {
                                                        r: '6',
                                                        strokeWidth: '2',
                                                        stroke: '#ffa726',
                                                    },
                                                }}
                                                bezier
                                                style={styles.chart}
                                            />
                                        </View>
                                    </>
                                )}

                                {/* Quick Stats */}
                                <View style={styles.statsCard}>
                                    <Text style={styles.statsTitle}>📊 Quick Stats</Text>
                                    <View style={styles.statRow}>
                                        <View style={styles.statItem}>
                                            <View style={styles.statCircle}>
                                                <Text style={styles.statValue}>{expenses.length}</Text>
                                            </View>
                                            <Text style={styles.statLabel}>Total Entries</Text>
                                        </View>
                                        <View style={styles.statDivider} />
                                        <View style={styles.statItem}>
                                            <View style={styles.statCircle}>
                                                <Text style={styles.statValue}>
                                                    {expenses.length > 0 ? Math.round(totalExpenses / expenses.length) : '0'}
                                                </Text>
                                            </View>
                                            <Text style={styles.statLabel}>Average ₹</Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        ) : (
                            // History View
                            <View style={styles.historyContainer}>
                                {/* Filters */}
                                <View style={styles.filtersCard}>
                                    <Text style={styles.filterTitle}>🔍 Filters</Text>

                                    <View style={styles.searchContainer}>
                                        <TextInput
                                            placeholder="Search by note or amount..."
                                            placeholderTextColor="#999"
                                            value={searchQuery}
                                            onChangeText={setSearchQuery}
                                            style={styles.searchInput}
                                        />
                                    </View>

                                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryFilters}>
                                        <TouchableOpacity
                                            style={[styles.filterChip, filterCategory === 'All' && styles.activeFilterChip]}
                                            onPress={() => setFilterCategory('All')}
                                        >
                                            <Text style={[styles.filterChipText, filterCategory === 'All' && styles.activeFilterChipText]}>
                                                All
                                            </Text>
                                        </TouchableOpacity>
                                        {EXPENSE_CATEGORIES.map(cat => (
                                            <TouchableOpacity
                                                key={cat}
                                                style={[styles.filterChip, filterCategory === cat && styles.activeFilterChip]}
                                                onPress={() => setFilterCategory(cat)}
                                            >
                                                <Text style={[styles.filterChipText, filterCategory === cat && styles.activeFilterChipText]}>
                                                    {cat}
                                                </Text>
                                            </TouchableOpacity>
                                        ))}
                                    </ScrollView>
                                </View>

                                {filteredExpenses.length === 0 ? (
                                    <View style={styles.emptyState}>
                                        <Text style={styles.emptyEmoji}>📊</Text>
                                        <Text style={styles.emptyText}>No expenses found</Text>
                                        <Text style={styles.emptySubtext}>
                                            {searchQuery || filterCategory !== 'All'
                                                ? 'Try adjusting your filters'
                                                : 'Add your first expense to get started!'}
                                        </Text>
                                    </View>
                                ) : (
                                    <View style={styles.expenseList}>
                                        {filteredExpenses.map((item, index) => (
                                            <TouchableOpacity
                                                key={item.id}
                                                onPress={() => {
                                                    setEditingExpense(item);
                                                    setShowEditModal(true);
                                                }}
                                                activeOpacity={0.7}
                                            >
                                                <View
                                                    style={[
                                                        styles.expenseCard,
                                                        { backgroundColor: index % 2 === 0 ? '#fff' : '#f8f9fa' }
                                                    ]}
                                                >
                                                    <View style={styles.expenseLeft}>
                                                        <View style={[styles.expenseIcon, { backgroundColor: CATEGORY_COLORS[item.category] || '#FF9F40' }]}>
                                                            <Text style={styles.expenseIconText}>
                                                                {item.category === 'Food' ? '🍔' :
                                                                    item.category === 'Transport' ? '🚗' :
                                                                        item.category === 'Bills' ? '💡' :
                                                                            item.category === 'Shopping' ? '🛍️' :
                                                                                item.category === 'Entertainment' ? '🎬' : '📦'}
                                                            </Text>
                                                        </View>
                                                        <View style={styles.expenseDetails}>
                                                            <Text style={styles.expenseAmount}>₹{item.amount.toFixed(2)}</Text>
                                                            <Text style={styles.expenseCategory}>{item.category}</Text>
                                                            <Text style={styles.expenseNote}>{item.note || 'No note'}</Text>
                                                            <Text style={styles.expenseDate}>{formatDate(item.date)}</Text>
                                                        </View>
                                                    </View>
                                                    <TouchableOpacity
                                                        style={styles.deleteButton}
                                                        onPress={(e) => {
                                                            e.stopPropagation();
                                                            Alert.alert(
                                                                'Delete Expense',
                                                                'Are you sure you want to delete this expense?',
                                                                [
                                                                    { text: 'Cancel', style: 'cancel' },
                                                                    {
                                                                        text: 'Delete',
                                                                        style: 'destructive',
                                                                        onPress: () => handleDeleteExpense(item.id)
                                                                    },
                                                                ]
                                                            );
                                                        }}
                                                    >
                                                        <Text style={styles.deleteButtonText}>🗑️</Text>
                                                    </TouchableOpacity>
                                                </View>
                                            </TouchableOpacity>
                                        ))}
                                    </View>
                                )}
                            </View>
                        )}
                    </Animated.View>
                </ScrollView>
            </LinearGradient>

            {/* Edit Modal */}
            <Modal
                visible={showEditModal}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setShowEditModal(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>Edit Expense</Text>

                        {editingExpense && (
                            <>
                                <View style={styles.inputWrapper}>
                                    <Text style={styles.inputLabel}>💵 Amount</Text>
                                    <TextInput
                                        placeholder="Enter amount"
                                        placeholderTextColor="#999"
                                        keyboardType="numeric"
                                        value={editingExpense.amount?.toString()}
                                        onChangeText={(text) => setEditingExpense({ ...editingExpense, amount: text })}
                                        style={styles.input}
                                    />
                                </View>

                                <View style={styles.inputWrapper}>
                                    <Text style={styles.inputLabel}>🏷️ Category</Text>
                                    <View style={styles.pickerContainer}>
                                        <Picker
                                            selectedValue={editingExpense.category}
                                            onValueChange={(itemValue) => setEditingExpense({ ...editingExpense, category: itemValue })}
                                            style={styles.picker}
                                        >
                                            {EXPENSE_CATEGORIES.map((cat) => (
                                                <Picker.Item label={cat} value={cat} key={cat} />
                                            ))}
                                        </Picker>
                                    </View>
                                </View>

                                <View style={styles.inputWrapper}>
                                    <Text style={styles.inputLabel}>📝 Note</Text>
                                    <TextInput
                                        placeholder="Note"
                                        placeholderTextColor="#999"
                                        value={editingExpense.note}
                                        onChangeText={(text) => setEditingExpense({ ...editingExpense, note: text })}
                                        style={[styles.input, styles.textArea]}
                                        multiline
                                        numberOfLines={3}
                                    />
                                </View>

                                <View style={styles.modalButtons}>
                                    <TouchableOpacity
                                        style={[styles.modalButton, styles.cancelButton]}
                                        onPress={() => setShowEditModal(false)}
                                    >
                                        <Text style={styles.cancelButtonText}>Cancel</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.modalButton, styles.saveButton]}
                                        onPress={handleUpdateExpense}
                                    >
                                        <Text style={styles.saveButtonText}>Save Changes</Text>
                                    </TouchableOpacity>
                                </View>
                            </>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    backgroundGradient: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 30,
    },
    animatedContainer: {
        flex: 1,
    },
    header: {
        paddingTop: 50,
        paddingBottom: 30,
        paddingHorizontal: 20,
    },
    headerContent: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    greeting: {
        fontSize: 16,
        color: '#fff',
        opacity: 0.9,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#fff',
    },
    signOutBtn: {
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    signOutText: {
        fontSize: 20,
    },
    totalCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 20,
        padding: 24,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.2,
        shadowRadius: 12,
        elevation: 8,
    },
    totalLabel: {
        fontSize: 14,
        color: '#6c757d',
        marginBottom: 8,
        fontWeight: '600',
    },
    totalAmount: {
        fontSize: 40,
        fontWeight: 'bold',
        color: '#667eea',
        marginBottom: 4,
    },
    expenseCount: {
        fontSize: 13,
        color: '#6c757d',
    },
    tabContainer: {
        flexDirection: 'row',
        marginHorizontal: 20,
        marginTop: 20,
        marginBottom: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 16,
        padding: 6,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
        elevation: 5,
    },
    tab: {
        flex: 1,
        paddingVertical: 14,
        alignItems: 'center',
        borderRadius: 12,
    },
    activeTab: {
        backgroundColor: '#667eea',
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 3,
    },
    tabText: {
        fontSize: 15,
        fontWeight: '600',
        color: '#6c757d',
    },
    activeTabText: {
        color: '#fff',
    },
    loadingContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
    },
    loadingText: {
        marginTop: 16,
        color: '#fff',
        fontSize: 16,
    },
    addExpenseContainer: {
        paddingHorizontal: 20,
    },
    card: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 24,
        padding: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
    },
    cardTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 24,
    },
    inputWrapper: {
        marginBottom: 20,
    },
    inputLabel: {
        fontSize: 15,
        fontWeight: '600',
        color: '#333',
        marginBottom: 10,
    },
    input: {
        backgroundColor: '#f8f9fa',
        borderWidth: 2,
        borderColor: '#e9ecef',
        padding: 16,
        borderRadius: 14,
        fontSize: 16,
        color: '#333',
    },
    textArea: {
        height: 90,
        textAlignVertical: 'top',
    },
    pickerContainer: {
        backgroundColor: '#f8f9fa',
        borderWidth: 2,
        borderColor: '#e9ecef',
        borderRadius: 14,
        overflow: 'hidden',
    },
    picker: {
        height: 55,
        width: '100%',
        color: '#333',
    },
    addButton: {
        backgroundColor: '#667eea',
        padding: 18,
        borderRadius: 14,
        alignItems: 'center',
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
        elevation: 8,
    },
    addButtonText: {
        color: '#fff',
        fontSize: 17,
        fontWeight: 'bold',
    },
    statsCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 24,
        padding: 24,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 6,
    },
    statsTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 20,
    },
    chart: {
        marginVertical: 8,
        borderRadius: 16,
    },
    statRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    statItem: {
        flex: 1,
        alignItems: 'center',
    },
    statCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#f0f4ff',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
        borderWidth: 3,
        borderColor: '#667eea',
    },
    statValue: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#667eea',
    },
    statLabel: {
        fontSize: 13,
        color: '#6c757d',
        fontWeight: '600',
    },
    statDivider: {
        width: 2,
        height: 60,
        backgroundColor: '#e9ecef',
    },
    historyContainer: {
        paddingHorizontal: 20,
        minHeight: 300,
    },
    filtersCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderRadius: 20,
        padding: 20,
        marginBottom: 20,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 5,
    },
    filterTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 16,
    },
    searchContainer: {
        marginBottom: 16,
    },
    searchInput: {
        backgroundColor: '#f8f9fa',
        borderWidth: 2,
        borderColor: '#e9ecef',
        padding: 14,
        borderRadius: 12,
        fontSize: 15,
        color: '#333',
    },
    categoryFilters: {
        flexDirection: 'row',
    },
    filterChip: {
        backgroundColor: '#f8f9fa',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
        marginRight: 10,
        borderWidth: 2,
        borderColor: '#e9ecef',
    },
    activeFilterChip: {
        backgroundColor: '#667eea',
        borderColor: '#667eea',
    },
    filterChipText: {
        fontSize: 14,
        fontWeight: '600',
        color: '#6c757d',
    },
    activeFilterChipText: {
        color: '#fff',
    },
    expenseList: {
        paddingBottom: 20,
    },
    expenseCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 18,
        borderRadius: 18,
        marginBottom: 14,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
        elevation: 4,
    },
    expenseLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    expenseIcon: {
        width: 56,
        height: 56,
        borderRadius: 28,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    expenseIconText: {
        fontSize: 26,
    },
    expenseDetails: {
        flex: 1,
    },
    expenseAmount: {
        fontSize: 19,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 2,
    },
    expenseCategory: {
        fontSize: 13,
        fontWeight: '600',
        color: '#667eea',
        marginBottom: 2,
    },
    expenseNote: {
        fontSize: 14,
        color: '#6c757d',
        marginBottom: 2,
    },
    expenseDate: {
        fontSize: 12,
        color: '#adb5bd',
    },
    deleteButton: {
        backgroundColor: '#ffe5e5',
        width: 44,
        height: 44,
        borderRadius: 22,
        alignItems: 'center',
        justifyContent: 'center',
    },
    deleteButtonText: {
        fontSize: 22,
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 60,
        paddingHorizontal: 40,
    },
    emptyEmoji: {
        fontSize: 72,
        marginBottom: 20,
    },
    emptyText: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        marginBottom: 10,
    },
    emptySubtext: {
        fontSize: 15,
        color: '#fff',
        textAlign: 'center',
        opacity: 0.8,
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 24,
        width: '90%',
        maxWidth: 400,
    },
    modalTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 24,
        textAlign: 'center',
    },
    modalButtons: {
        flexDirection: 'row',
        gap: 12,
        marginTop: 8,
    },
    modalButton: {
        flex: 1,
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
    },
    cancelButton: {
        backgroundColor: '#f8f9fa',
        borderWidth: 2,
        borderColor: '#e9ecef',
    },
    cancelButtonText: {
        color: '#6c757d',
        fontSize: 16,
        fontWeight: '600',
    },
    saveButton: {
        backgroundColor: '#667eea',
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});