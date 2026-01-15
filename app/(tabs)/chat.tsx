import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TextInput, TouchableOpacity, 
  ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
  Dimensions, Image, Modal
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech'; 

const { width, height } = Dimensions.get('window');

import { db } from '../../config/firebase'; 
import { 
  collection, addDoc, query, orderBy, onSnapshot, 
  serverTimestamp, deleteDoc, doc, updateDoc 
} from 'firebase/firestore';

const THEMES = [
  { id: 'blue', color: '#007AFF' },
  { id: 'purple', color: '#5856D6' },
  { id: 'green', color: '#34C759' },
  { id: 'dark', color: '#1C1C1E' },
];

export default function GroqChat() {
  const router = useRouter();
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTheme, setActiveTheme] = useState('#5856D6');
  const [showFavorites, setShowFavorites] = useState(false);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const GROQ_API_KEY = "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";

  useEffect(() => {
    const q = query(collection(db, "chats"), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(docs);
    });
    return () => { unsubscribe(); Speech.stop(); };
  }, []);

  // --- NOUVEAU : FONCTION DE SUPPRESSION ---
  const confirmDelete = (messageId: string) => {
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    Alert.alert(
      "Supprimer le message",
      "Voulez-vous vraiment supprimer ce message ? Cette action est irréversible.",
      [
        { text: "Annuler", style: "cancel" },
        { 
          text: "Supprimer", 
          style: "destructive", 
          onPress: async () => {
            try {
              await deleteDoc(doc(db, "chats", messageId));
            } catch (e) {
              Alert.alert("Erreur", "Impossible de supprimer le message.");
            }
          } 
        }
      ]
    );
  };

  const handleVoice = async (text: string, id: string) => {
    const speaking = await Speech.isSpeakingAsync();
    if (speaking && currentlySpeakingId === id) {
      Speech.stop();
      setCurrentlySpeakingId(null);
    } else {
      Speech.stop();
      setCurrentlySpeakingId(id);
      Speech.speak(text, {
        language: 'fr-FR',
        onDone: () => setCurrentlySpeakingId(null),
        onStopped: () => setCurrentlySpeakingId(null),
      });
    }
  };

  const toggleLike = async (messageId: string, currentStatus: boolean) => {
    try {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await updateDoc(doc(db, "chats", messageId), { isLiked: !currentStatus });
    } catch (e) { console.error(e); }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;
    const userText = input;
    setInput('');
    setIsTyping(true);

    try {
      await addDoc(collection(db, "chats"), {
        role: "user", content: userText, createdAt: serverTimestamp(), isLiked: false 
      });

      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": `Bearer ${GROQ_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [{ role: "system", content: "Expert BioFlux." }, ...messages.slice(-3).map(m => ({role: m.role, content: m.content})), { role: "user", content: userText }],
        })
      });
      
      const data = await response.json();
      const botReply = data.choices[0].message.content;
      handleVoice(botReply, "new-temp-id");

      await addDoc(collection(db, "chats"), {
        role: "assistant", content: botReply, createdAt: serverTimestamp(), isLiked: false
      });
    } catch (e) { Alert.alert("Erreur", "Connexion interrompue."); }
    finally { setIsTyping(false); }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[styles.container, activeTheme === '#1C1C1E' && {backgroundColor: '#000'}]}>
      
      {/* HEADER */}
      <View style={[styles.header, activeTheme === '#1C1C1E' && {backgroundColor: '#1C1C1E', borderBottomColor: '#333'}]}>
        <TouchableOpacity onPress={() => router.push('/home')}>
          <MaterialCommunityIcons name="home-variant" size={28} color={activeTheme} />
        </TouchableOpacity>
        <View style={styles.themePicker}>
          {THEMES.map(t => (
            <TouchableOpacity key={t.id} onPress={() => setActiveTheme(t.color)}
              style={[styles.themeDot, { backgroundColor: t.color, borderWidth: activeTheme === t.color ? 2 : 0, borderColor: '#FFF' }]} 
            />
          ))}
        </View>
        <TouchableOpacity onPress={() => setShowFavorites(true)}>
          <View style={[styles.favBadge, {backgroundColor: activeTheme}]}>
            <MaterialCommunityIcons name="heart" size={18} color="#FFF" />
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView ref={scrollViewRef} style={styles.chatArea} onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}>
        {messages.map((msg) => (
          <View key={msg.id} style={[styles.messageRow, msg.role === 'user' ? styles.userRow : styles.botRow]}>
            {msg.role === 'assistant' && <Image source={{ uri: 'https://cdn-icons-png.flaticon.com/512/4712/4712035.png' }} style={styles.avatar} />}
            <View>
              {/* APPUI LONG POUR SUPPRIMER / SIMPLE POUR LIKER OU VOIX */}
              <TouchableOpacity 
                onLongPress={() => confirmDelete(msg.id)} // Déclenche la suppression
                onPress={() => msg.role === 'user' ? toggleLike(msg.id, msg.isLiked) : null}
                style={[styles.bubble, msg.role === 'user' ? { backgroundColor: activeTheme, borderBottomRightRadius: 2 } : styles.botBubble]}
              >
                <Text style={[styles.msgText, msg.role === 'user' ? styles.userText : styles.botText]}>{msg.content}</Text>
                
                {msg.role === 'assistant' && (
                  <View style={styles.botActions}>
                    <TouchableOpacity onPress={() => handleVoice(msg.content, msg.id)}>
                        <MaterialCommunityIcons name={currentlySpeakingId === msg.id ? "stop-circle" : "volume-high"} size={20} color={currentlySpeakingId === msg.id ? "#FF3B30" : activeTheme} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => toggleLike(msg.id, msg.isLiked)} style={{marginLeft: 10}}>
                        <MaterialCommunityIcons name={msg.isLiked ? "heart" : "heart-outline"} size={20} color={msg.isLiked ? "#FF3B30" : "#CCC"} />
                    </TouchableOpacity>
                  </View>
                )}

                {msg.isLiked && msg.role === 'user' && <View style={styles.heartPos}><MaterialCommunityIcons name="heart" size={12} color="#FF3B30" /></View>}
              </TouchableOpacity>
            </View>
            {msg.role === 'user' && <Image source={{ uri: 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png' }} style={styles.avatar} />}
          </View>
        ))}
        {isTyping && <ActivityIndicator color={activeTheme} style={{alignSelf: 'flex-start', marginLeft: 50}} />}
      </ScrollView>

      <View style={[styles.inputContainer, activeTheme === '#1C1C1E' && {backgroundColor: '#1C1C1E', borderTopColor: '#333'}]}>
        <TextInput style={[styles.input, activeTheme === '#1C1C1E' && {backgroundColor: '#333', color: '#FFF'}]} placeholder="Message..." value={input} onChangeText={setInput} placeholderTextColor="#999" />
        <TouchableOpacity style={[styles.sendBtn, { backgroundColor: activeTheme }]} onPress={sendMessage}>
          <MaterialCommunityIcons name="send" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* MODAL FAVORIS */}
      <Modal visible={showFavorites} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Favoris 📖</Text>
              <TouchableOpacity onPress={() => { Speech.stop(); setShowFavorites(false); }}><MaterialCommunityIcons name="close-circle" size={30} color="#CCC" /></TouchableOpacity>
            </View>
            <ScrollView>
              {messages.filter(m => m.isLiked).map(fav => (
                <TouchableOpacity key={fav.id} onLongPress={() => confirmDelete(fav.id)} style={styles.favItem}>
                  <TouchableOpacity onPress={() => handleVoice(fav.content, fav.id)}>
                    <MaterialCommunityIcons name={currentlySpeakingId === fav.id ? "stop-circle" : "volume-high"} size={22} color={currentlySpeakingId === fav.id ? "#FF3B30" : activeTheme} />
                  </TouchableOpacity>
                  <Text style={styles.favText}>{fav.content}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FB' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 15, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#EEE' },
  themePicker: { flexDirection: 'row', gap: 8 },
  themeDot: { width: 18, height: 18, borderRadius: 9 },
  favBadge: { padding: 8, borderRadius: 12 },
  chatArea: { flex: 1, padding: 15 },
  messageRow: { flexDirection: 'row', marginBottom: 15, alignItems: 'flex-end' },
  userRow: { justifyContent: 'flex-end' },
  botRow: { justifyContent: 'flex-start' },
  avatar: { width: 34, height: 34, borderRadius: 17, marginHorizontal: 8 },
  bubble: { padding: 14, borderRadius: 20, maxWidth: width * 0.65, position: 'relative' },
  botBubble: { backgroundColor: '#FFF', borderBottomLeftRadius: 2, elevation: 2 },
  botActions: { flexDirection: 'row', alignSelf: 'flex-end', marginTop: 8, alignItems: 'center' },
  msgText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFF', fontWeight: '500' },
  botText: { color: '#1C1C1E' },
  heartPos: { position: 'absolute', bottom: -6, right: 10, backgroundColor: '#FFF', borderRadius: 10, padding: 3, elevation: 3 },
  inputContainer: { flexDirection: 'row', padding: 15, backgroundColor: '#FFF', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#EEE', paddingBottom: Platform.OS === 'ios' ? 35 : 15 },
  input: { flex: 1, backgroundColor: '#F2F2F7', borderRadius: 25, paddingHorizontal: 20, height: 45, marginRight: 10 },
  sendBtn: { width: 45, height: 45, borderRadius: 22.5, justifyContent: 'center', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', height: height * 0.7, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: '800' },
  favItem: { flexDirection: 'row', gap: 15, backgroundColor: '#F8F9FB', padding: 15, borderRadius: 15, marginBottom: 12, alignItems: 'center' },
  favText: { flex: 1, color: '#333', fontSize: 14 }
});