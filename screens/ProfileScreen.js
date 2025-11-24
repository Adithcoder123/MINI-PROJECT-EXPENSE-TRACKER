// screens/ProfileScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  TextInput,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { signOutUser } from '../firebase/auth.js';
import { auth } from '../firebase/config.js';
import { getExpenses } from '../firebase/firestore.js';
import * as Haptics from 'expo-haptics';

export default function ProfileScreen() {
  const [expenses, setExpenses] = useState([]);
  const [userName, setUserName] = useState('User');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editName, setEditName] = useState('');

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    // Get user email
    const userEmail = auth.currentUser?.email || '';
    // Extract name from email (before @)
    const name = userEmail.split('@')[0];
    setUserName(name.charAt(0).toUpperCase() + name.slice(1));
    
    // Load expenses for stats
    try {
      const data = await getExpenses();
      setExpenses(data);
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            await signOutUser();
          },
        },
      ]
    );
  };

  // Calculate stats
  const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const avgExpense = expenses.length > 0 ? totalExpenses / expenses.length : 0;
  
  // Get category breakdown
  const categoryBreakdown = {};
  expenses.forEach(exp => {
    const cat = exp.category || 'Others';
    categoryBreakdown[cat] = (categoryBreakdown[cat] || 0) + exp.amount;
  });
  
  const topCategory = Object.keys(categoryBreakdown).length > 0
    ? Object.keys(categoryBreakdown).reduce((a, b) => 
        categoryBreakdown[a] > categoryBreakdown[b] ? a : b
      )
    : 'None';

  // Get this month's expenses
  const thisMonth = new Date().getMonth();
  const thisYear = new Date().getFullYear();
  const monthlyExpenses = expenses.filter(exp => {
    const expDate = new Date(exp.date);
    return expDate.getMonth() === thisMonth && expDate.getFullYear() === thisYear;
  });
  const monthlyTotal = monthlyExpenses.reduce((sum, exp) => sum + exp.amount, 0);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2', '#f093fb']}
        style={styles.backgroundGradient}
      >
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Header */}
          <View style={styles.header}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={['#FF6B6B', '#FFE66D', '#4ECDC4']}
                style={styles.avatar}
              >
                <Text style={styles.avatarText}>
                  {userName.charAt(0).toUpperCase()}
                </Text>
              </LinearGradient>
            </View>
            
            <Text style={styles.userName}>{userName}</Text>
            <Text style={styles.userEmail}>{auth.currentUser?.email}</Text>
            
            <TouchableOpacity 
              style={styles.editProfileBtn}
              onPress={() => {
                setEditName(userName);
                setShowEditModal(true);
              }}
            >
              <Text style={styles.editProfileText}>✏️ Edit Profile</Text>
            </TouchableOpacity>
          </View>

          {/* Stats Section */}
          <View style={styles.statsContainer}>
            <Text style={styles.sectionTitle}>📊 Your Statistics</Text>
            
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <LinearGradient
                  colors={['#667eea', '#764ba2']}
                  style={styles.statGradient}
                >
                  <Text style={styles.statIcon}>💰</Text>
                  <Text style={styles.statValue}>₹{totalExpenses.toFixed(0)}</Text>
                  <Text style={styles.statLabel}>Total Spent</Text>
                </LinearGradient>
              </View>

              <View style={styles.statCard}>
                <LinearGradient
                  colors={['#f093fb', '#f5576c']}
                  style={styles.statGradient}
                >
                  <Text style={styles.statIcon}>📝</Text>
                  <Text style={styles.statValue}>{expenses.length}</Text>
                  <Text style={styles.statLabel}>Transactions</Text>
                </LinearGradient>
              </View>

              <View style={styles.statCard}>
                <LinearGradient
                  colors={['#4facfe', '#00f2fe']}
                  style={styles.statGradient}
                >
                  <Text style={styles.statIcon}>📊</Text>
                  <Text style={styles.statValue}>₹{avgExpense.toFixed(0)}</Text>
                  <Text style={styles.statLabel}>Average</Text>
                </LinearGradient>
              </View>

              <View style={styles.statCard}>
                <LinearGradient
                  colors={['#43e97b', '#38f9d7']}
                  style={styles.statGradient}
                >
                  <Text style={styles.statIcon}>🗓️</Text>
                  <Text style={styles.statValue}>₹{monthlyTotal.toFixed(0)}</Text>
                  <Text style={styles.statLabel}>This Month</Text>
                </LinearGradient>
              </View>
            </View>
          </View>

          {/* Insights Section */}
          <View style={styles.insightsContainer}>
            <Text style={styles.sectionTitle}>💡 Quick Insights</Text>
            
            <View style={styles.insightCard}>
              <View style={styles.insightRow}>
                <Text style={styles.insightIcon}>🏆</Text>
                <View style={styles.insightContent}>
                  <Text style={styles.insightLabel}>Top Category</Text>
                  <Text style={styles.insightValue}>{topCategory}</Text>
                </View>
              </View>
            </View>

            <View style={styles.insightCard}>
              <View style={styles.insightRow}>
                <Text style={styles.insightIcon}>📅</Text>
                <View style={styles.insightContent}>
                  <Text style={styles.insightLabel}>Account Created</Text>
                  <Text style={styles.insightValue}>
                    {new Date(auth.currentUser?.metadata?.creationTime || Date.now())
                      .toLocaleDateString('en-IN', { 
                        day: 'numeric', 
                        month: 'long', 
                        year: 'numeric' 
                      })}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.insightCard}>
              <View style={styles.insightRow}>
                <Text style={styles.insightIcon}>🔐</Text>
                <View style={styles.insightContent}>
                  <Text style={styles.insightLabel}>Last Sign In</Text>
                  <Text style={styles.insightValue}>
                    {new Date(auth.currentUser?.metadata?.lastSignInTime || Date.now())
                      .toLocaleDateString('en-IN', { 
                        day: 'numeric', 
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Actions Section */}
          <View style={styles.actionsContainer}>
            <Text style={styles.sectionTitle}>⚙️ Settings</Text>
            
            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>🔔</Text>
              <Text style={styles.actionText}>Notifications</Text>
              <Text style={styles.actionArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>🌙</Text>
              <Text style={styles.actionText}>Dark Mode</Text>
              <Text style={styles.actionArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>💳</Text>
              <Text style={styles.actionText}>Export Data</Text>
              <Text style={styles.actionArrow}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton}>
              <Text style={styles.actionIcon}>ℹ️</Text>
              <Text style={styles.actionText}>About App</Text>
              <Text style={styles.actionArrow}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Sign Out Button */}
          <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
            <Text style={styles.signOutButtonText}>🚪 Sign Out</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Expense Tracker v1.0</Text>
            <Text style={styles.footerSubtext}>Made with ❤️</Text>
          </View>
        </ScrollView>
      </LinearGradient>

      {/* Edit Name Modal */}
      <Modal visible={showEditModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Profile</Text>
            
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Display Name</Text>
              <TextInput
                placeholder="Enter your name"
                placeholderTextColor="#999"
                value={editName}
                onChangeText={setEditName}
                style={styles.input}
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
                onPress={() => {
                  setUserName(editName);
                  setShowEditModal(false);
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  Alert.alert('Success', '✅ Profile updated!');
                }}
              >
                <Text style={styles.saveButtonText}>Save</Text>
              </TouchableOpacity>
            </View>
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
    paddingBottom: 100,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  avatarContainer: {
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 10,
  },
  avatarText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#fff',
  },
  userName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginBottom: 16,
  },
  editProfileBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  editProfileText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    width: '48%',
    marginBottom: 12,
  },
  statGradient: {
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  statIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
  },
  insightsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  insightCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  insightRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  insightIcon: {
    fontSize: 32,
    marginRight: 16,
  },
  insightContent: {
    flex: 1,
  },
  insightLabel: {
    fontSize: 12,
    color: '#6c757d',
    marginBottom: 4,
  },
  insightValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  actionsContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 24,
    marginRight: 16,
  },
  actionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  actionArrow: {
    fontSize: 24,
    color: '#6c757d',
  },
  signOutButton: {
    marginHorizontal: 20,
    backgroundColor: '#f44336',
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#f44336',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    marginBottom: 24,
  },
  signOutButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  footer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  footerText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.8,
    marginBottom: 4,
  },
  footerSubtext: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.6,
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
    marginBottom: 20,
    textAlign: 'center',
  },
  inputWrapper: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    padding: 16,
    borderRadius: 12,
    fontSize: 16,
    color: '#333',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalButton: {
    flex: 1,
    paddingVertical: 14,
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