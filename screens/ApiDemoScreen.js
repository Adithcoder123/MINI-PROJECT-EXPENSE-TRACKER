// screens/ApiDemoScreen.js
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  TextInput,
  Modal,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import axios from 'axios';

const API_BASE_URL = 'https://jsonplaceholder.typicode.com';

export default function ApiDemoScreen({ navigation }) {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeMethod, setActiveMethod] = useState('GET');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [newPost, setNewPost] = useState({ title: '', body: '' });
  const [editingPost, setEditingPost] = useState(null);

  // GET - Fetch all posts
  const fetchPosts = async () => {
    setLoading(true);
    setActiveMethod('GET');
    try {
      const response = await axios.get(`${API_BASE_URL}/posts`);
      // Get only first 10 posts for demo
      setPosts(response.data.slice(0, 10));
      Alert.alert('Success', `✅ Fetched ${response.data.slice(0, 10).length} posts using GET method`);
    } catch (error) {
      console.error('Error fetching data:', error);
      Alert.alert('Error', 'Failed to fetch posts');
    } finally {
      setLoading(false);
    }
  };

  // POST - Create a new post
  const createPost = async () => {
    if (!newPost.title || !newPost.body) {
      Alert.alert('Error', 'Please fill in both title and body');
      return;
    }

    setLoading(true);
    setActiveMethod('POST');
    try {
      const response = await axios.post(`${API_BASE_URL}/posts`, {
        title: newPost.title,
        body: newPost.body,
        userId: 1,
      });
      
      // Add the new post to the beginning of the list
      setPosts([response.data, ...posts]);
      setNewPost({ title: '', body: '' });
      setShowAddModal(false);
      Alert.alert('Success', `✅ Created new post with ID: ${response.data.id} using POST method`);
    } catch (error) {
      console.error('Error creating post:', error);
      Alert.alert('Error', 'Failed to create post');
    } finally {
      setLoading(false);
    }
  };

  // PUT - Update a post
  const updatePost = async () => {
    if (!editingPost || !editingPost.title || !editingPost.body) {
      Alert.alert('Error', 'Please fill in both title and body');
      return;
    }

    setLoading(true);
    setActiveMethod('PUT');
    try {
      const response = await axios.put(`${API_BASE_URL}/posts/${editingPost.id}`, {
        id: editingPost.id,
        title: editingPost.title,
        body: editingPost.body,
        userId: editingPost.userId,
      });
      
      // Update the post in the list
      setPosts(posts.map(post => 
        post.id === editingPost.id ? response.data : post
      ));
      setEditingPost(null);
      setShowEditModal(false);
      Alert.alert('Success', `✅ Updated post ID: ${response.data.id} using PUT method`);
    } catch (error) {
      console.error('Error updating post:', error);
      Alert.alert('Error', 'Failed to update post');
    } finally {
      setLoading(false);
    }
  };

  // DELETE - Delete a post
  const deletePost = async (postId) => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this post?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            setActiveMethod('DELETE');
            try {
              await axios.delete(`${API_BASE_URL}/posts/${postId}`);
              
              // Remove the post from the list
              setPosts(posts.filter(post => post.id !== postId));
              Alert.alert('Success', `✅ Deleted post ID: ${postId} using DELETE method`);
            } catch (error) {
              console.error('Error deleting post:', error);
              Alert.alert('Error', 'Failed to delete post');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const renderPost = ({ item, index }) => (
    <View style={[styles.postCard, { backgroundColor: index % 2 === 0 ? '#fff' : '#f8f9fa' }]}>
      <View style={styles.postHeader}>
        <View style={styles.postIdBadge}>
          <Text style={styles.postIdText}>#{item.id}</Text>
        </View>
        <Text style={styles.postUserId}>User {item.userId}</Text>
      </View>
      
      <Text style={styles.postTitle}>{item.title}</Text>
      <Text style={styles.postBody} numberOfLines={3}>{item.body}</Text>
      
      <View style={styles.postActions}>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => {
            setEditingPost(item);
            setShowEditModal(true);
          }}
        >
          <Text style={styles.editButtonText}>✏️ Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => deletePost(item.id)}
        >
          <Text style={styles.deleteButtonText}>🗑️ Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#667eea', '#764ba2', '#f093fb']} style={styles.backgroundGradient}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>REST API Demo</Text>
          <Text style={styles.headerSubtitle}>GET • POST • PUT • DELETE</Text>
        </View>

        {/* Method Indicator */}
        {loading && (
          <View style={styles.methodIndicator}>
            <ActivityIndicator color="#fff" />
            <Text style={styles.methodText}>Executing {activeMethod} request...</Text>
          </View>
        )}

        {/* Action Buttons */}
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.getButton]}
            onPress={fetchPosts}
            disabled={loading}
          >
            <Text style={styles.actionButtonText}>🔄 GET Posts</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.postButton]}
            onPress={() => setShowAddModal(true)}
            disabled={loading}
          >
            <Text style={styles.actionButtonText}>➕ POST New</Text>
          </TouchableOpacity>
        </View>

        {/* Posts List */}
        <View style={styles.listContainer}>
          <View style={styles.listHeader}>
            <Text style={styles.listTitle}>📝 Posts ({posts.length})</Text>
            <Text style={styles.listSubtitle}>Tap Edit to use PUT, tap Delete to use DELETE</Text>
          </View>

          {loading && posts.length === 0 ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#fff" />
              <Text style={styles.loadingText}>Loading posts...</Text>
            </View>
          ) : (
            <FlatList
              data={posts}
              renderItem={renderPost}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </LinearGradient>

      {/* Add Post Modal (POST) */}
      <Modal visible={showAddModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>➕ Create New Post (POST)</Text>
            
            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Title</Text>
              <TextInput
                placeholder="Enter post title"
                placeholderTextColor="#999"
                value={newPost.title}
                onChangeText={(text) => setNewPost({ ...newPost, title: text })}
                style={styles.input}
              />
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Body</Text>
              <TextInput
                placeholder="Enter post content"
                placeholderTextColor="#999"
                value={newPost.body}
                onChangeText={(text) => setNewPost({ ...newPost, body: text })}
                style={[styles.input, styles.textArea]}
                multiline
                numberOfLines={4}
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={() => {
                  setShowAddModal(false);
                  setNewPost({ title: '', body: '' });
                }}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton]}
                onPress={createPost}
              >
                <Text style={styles.saveButtonText}>Create Post</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Post Modal (PUT) */}
      <Modal visible={showEditModal} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>✏️ Edit Post (PUT)</Text>
            
            {editingPost && (
              <>
                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Title</Text>
                  <TextInput
                    placeholder="Enter post title"
                    placeholderTextColor="#999"
                    value={editingPost.title}
                    onChangeText={(text) => setEditingPost({ ...editingPost, title: text })}
                    style={styles.input}
                  />
                </View>

                <View style={styles.inputWrapper}>
                  <Text style={styles.inputLabel}>Body</Text>
                  <TextInput
                    placeholder="Enter post content"
                    placeholderTextColor="#999"
                    value={editingPost.body}
                    onChangeText={(text) => setEditingPost({ ...editingPost, body: text })}
                    style={[styles.input, styles.textArea]}
                    multiline
                    numberOfLines={4}
                  />
                </View>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.cancelButton]}
                    onPress={() => {
                      setShowEditModal(false);
                      setEditingPost(null);
                    }}
                  >
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalButton, styles.saveButton]}
                    onPress={updatePost}
                  >
                    <Text style={styles.saveButtonText}>Update Post</Text>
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
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
  },
  methodIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  methodText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 12,
  },
  actionButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  getButton: {
    backgroundColor: '#4CAF50',
  },
  postButton: {
    backgroundColor: '#2196F3',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  listContainer: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
  },
  listHeader: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  listTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  listSubtitle: {
    fontSize: 13,
    color: '#6c757d',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    color: '#667eea',
    fontSize: 16,
  },
  postCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  postHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  postIdBadge: {
    backgroundColor: '#667eea',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  postIdText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  postUserId: {
    fontSize: 12,
    color: '#6c757d',
  },
  postTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  postBody: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
    marginBottom: 12,
  },
  postActions: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#FFC107',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#f44336',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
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
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
    textAlign: 'center',
  },
  inputWrapper: {
    marginBottom: 16,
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
    padding: 14,
    borderRadius: 12,
    fontSize: 16,
    color: '#333',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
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