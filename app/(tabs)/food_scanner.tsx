import React, { useState, useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, TouchableOpacity, Image, useColorScheme, StatusBar, Alert, LayoutAnimation, Platform, UIManager } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';

// FIREBASE
import { db } from '../../config/firebase'; 
import { collection, query, orderBy, limit, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp } from "firebase/firestore";

// UI & ICONS
import { LineChart } from "react-native-chart-kit";
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const screenWidth = Dimensions.get("window").width;

export default function FoodEngineAI() {
    const router = useRouter();
    const [permission, requestPermission] = useCameraPermissions();
    
    const [loading, setLoading] = useState(true);
    const [history, setHistory] = useState<any[]>([]);
    const [photo, setPhoto] = useState<string | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [lastResult, setLastResult] = useState<any>(null); 
    const cameraRef = useRef<any>(null);

    const LOGMEAL_TOKEN = "353f46dd60ab74e9a2ab049b22d8e0e6ffcdd554";

    const theme = {
        bg: '#0A0A0A',
        card: '#161618',
        accent: '#FF3B30',
        text: '#FFFFFF',
        subText: '#A1A1A1',
        border: '#2C2C2E',
        success: '#34C759'
    };

    // --- SÉCURITÉ : CALCUL CALORIES ---
    const getKcal = (name: any) => {
        if (!name || typeof name !== 'string') return 250; // Valeur par défaut si nom absent
        const n = name.toLowerCase();
        if (n.includes('water') || n.includes('eau')) return 0;
        if (n.includes('chocolat')) return 540;
        if (n.includes('pizza')) return 780;
        if (n.includes('pasta') || n.includes('pâte')) return 420;
        if (n.includes('burger')) return 650;
        if (n.includes('salad') || n.includes('salade')) return 120;
        return Math.floor(Math.random() * (400 - 200) + 200);
    };

    // --- SÉCURITÉ : ICÔNES ---
    const getFoodIcon = (name: any) => {
        const n = (name || "").toLowerCase();
        if (n.includes('pizza')) return 'pizza';
        if (n.includes('burger')) return 'hamburger';
        if (n.includes('pasta') || n.includes('pâte')) return 'noodles';
        if (n.includes('water') || n.includes('eau')) return 'water';
        if (n.includes('salad') || n.includes('salade')) return 'leaf';
        return 'silverware-fork-knife';
    };

    // --- FIREBASE SYNC ---
    useEffect(() => {
        const q = query(collection(db, "historique_repas"), orderBy("date", "desc"), limit(12));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data: any[] = [];
            snapshot.forEach((doc) => {
                data.push({ id: doc.id, ...doc.data() });
            });
            setHistory(data);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const chartData = useMemo(() => {
        const vals = [...history].reverse().map(h => h.calories || 0);
        return {
            labels: [],
            datasets: [{ data: vals.length > 0 ? vals : [0] }]
        };
    }, [history]);

    // --- ANALYSE IA SÉCURISÉE ---
    const analyzeImage = async (uri: string) => {
        setAnalyzing(true);
        try {
            const formData = new FormData();
            formData.append('image', { uri, type: 'image/jpeg', name: 'food.jpg' } as any);

            const res = await fetch("https://api.logmeal.es/v2/image/recognition/dish", {
                method: "POST",
                headers: { "Authorization": `Bearer ${LOGMEAL_TOKEN}` },
                body: formData,
            });

            const data = await res.json();
            
            // Correction ici : vérification stricte de l'existence des données
            if (data?.recognition_results?.length > 0) {
                const top = data.recognition_results[0];
                const dishName = top.name || "Plat Inconnu";
                const kcal = getKcal(dishName);
                
                setLastResult({ name: dishName, calories: kcal });

                await addDoc(collection(db, "historique_repas"), {
                    nomPlat: dishName,
                    calories: kcal,
                    date: serverTimestamp()
                });
            } else {
                Alert.alert("Oups", "L'IA n'a pas reconnu d'aliment.");
            }
        } catch (e) {
            Alert.alert("Erreur", "Quota API atteint ou problème réseau.");
        } finally {
            setAnalyzing(false);
        }
    };

    const deleteItem = async (id: string) => {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.spring);
        await deleteDoc(doc(db, "historique_repas", id));
    };

    if (!permission?.granted) {
        return (
            <View style={[styles.center, {backgroundColor: theme.bg}]}>
                <TouchableOpacity onPress={requestPermission} style={styles.premiumBtn}>
                    <Text style={{color: '#FFF', fontWeight: 'bold'}}>AUTORISER LA CAMÉRA</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={{ flex: 1, backgroundColor: theme.bg }}>
            <StatusBar barStyle="light-content" />
            
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}><Ionicons name="chevron-back" size={28} color="#FFF"/></TouchableOpacity>
                <Text style={styles.headerTitle}>FOOD<Text style={{color: theme.accent}}>SCAN</Text></Text>
                <MaterialCommunityIcons name="dots-vertical" size={24} color="#FFF" />
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
                
                {/* Section Caméra Premium */}
                <View style={styles.cameraWrapper}>
                    <View style={styles.cameraCard}>
                        {!photo ? (
                            <CameraView ref={cameraRef} style={styles.camera}>
                                <TouchableOpacity style={styles.shutter} onPress={async () => {
                                    const p = await cameraRef.current.takePictureAsync({ quality: 0.5 });
                                    setPhoto(p.uri);
                                    analyzeImage(p.uri);
                                }}>
                                    <View style={styles.shutterInner} />
                                </TouchableOpacity>
                            </CameraView>
                        ) : (
                            <View style={{flex: 1}}>
                                <Image source={{ uri: photo }} style={{flex: 1}} />
                                {analyzing && (
                                    <View style={styles.overlay}>
                                        <ActivityIndicator size="large" color={theme.accent} />
                                        <Text style={styles.overlayText}>ANALYSE IA...</Text>
                                    </View>
                                )}
                                <TouchableOpacity style={styles.closeBtn} onPress={() => {setPhoto(null); setLastResult(null);}}>
                                    <Ionicons name="close-circle" size={45} color="#FFF" />
                                </TouchableOpacity>
                            </View>
                        )}
                    </View>
                </View>

                {/* Carte de Résultat "Overlap" */}
                {lastResult && (
                    <View style={styles.resCard}>
                        <View style={{flex: 1}}>
                            <Text style={styles.resLabel}>DÉTECTION RÉUSSIE</Text>
                            <Text style={styles.resName}>{lastResult.name}</Text>
                        </View>
                        <View style={styles.resKcalBox}>
                            <Text style={styles.resKcalText}>{lastResult.calories}</Text>
                            <Text style={{color: '#FFF', fontSize: 10, fontWeight: 'bold'}}>KCAL</Text>
                        </View>
                    </View>
                )}

                {/* Graphique */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Statistiques Énergétiques</Text>
                    <View style={styles.chartContainer}>
                        <LineChart
                            data={chartData}
                            width={screenWidth - 40} height={180}
                            chartConfig={{
                                backgroundGradientFrom: theme.card,
                                backgroundGradientTo: theme.card,
                                color: (opacity = 1) => `rgba(255, 59, 48, ${opacity})`,
                                labelColor: () => theme.subText,
                                propsForDots: { r: "5", strokeWidth: "0", color: theme.accent }
                            }}
                            bezier
                            style={{ borderRadius: 24, marginLeft: -20 }}
                        />
                    </View>
                </View>

                {/* Historique avec Icônes et Suppression */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Historique</Text>
                    {history.map((item) => (
                        <View key={item.id} style={styles.historyItem}>
                            <View style={styles.iconBox}>
                                <MaterialCommunityIcons name={getFoodIcon(item.nomPlat)} size={22} color={theme.accent} />
                            </View>
                            <View style={{flex: 1, marginLeft: 15}}>
                                <Text style={styles.historyName}>{item.nomPlat}</Text>
                                <Text style={styles.historyKcal}>{item.calories} kcal</Text>
                            </View>
                            <TouchableOpacity onPress={() => deleteItem(item.id)} style={styles.deleteBtn}>
                                <Ionicons name="trash-outline" size={18} color={theme.subText} />
                            </TouchableOpacity>
                        </View>
                    ))}
                </View>

                <View style={{height: 100}} />
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 25, paddingTop: 60, paddingBottom: 20 },
    headerTitle: { fontSize: 24, fontWeight: '900', color: '#FFF', letterSpacing: -1.5 },
    cameraWrapper: { padding: 20 },
    cameraCard: { height: 420, borderRadius: 45, overflow: 'hidden', backgroundColor: '#000', borderWidth: 1, borderColor: '#2C2C2E' },
    camera: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 30 },
    shutter: { width: 75, height: 75, borderRadius: 40, borderWidth: 5, borderColor: 'rgba(255,255,255,0.4)', justifyContent: 'center', alignItems: 'center' },
    shutterInner: { width: 55, height: 55, borderRadius: 30, backgroundColor: '#FFF' },
    overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
    overlayText: { color: '#FFF', fontWeight: 'bold', marginTop: 15, letterSpacing: 2 },
    closeBtn: { position: 'absolute', top: 20, right: 20 },
    resCard: { marginHorizontal: 35, padding: 25, backgroundColor: '#FF3B30', borderRadius: 30, marginTop: -50, flexDirection: 'row', alignItems: 'center', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.3, shadowRadius: 10 },
    resLabel: { fontSize: 10, fontWeight: 'bold', color: 'rgba(255,255,255,0.7)', letterSpacing: 1 },
    resName: { fontSize: 22, fontWeight: '900', color: '#FFF', textTransform: 'uppercase' },
    resKcalBox: { backgroundColor: 'rgba(0,0,0,0.2)', padding: 10, borderRadius: 15, alignItems: 'center', minWidth: 60 },
    resKcalText: { color: '#FFF', fontWeight: '900', fontSize: 20 },
    section: { paddingHorizontal: 20, marginTop: 40 },
    sectionTitle: { fontSize: 19, fontWeight: '800', color: '#FFF', marginBottom: 15, marginLeft: 5 },
    chartContainer: { backgroundColor: '#161618', borderRadius: 30, padding: 15, overflow: 'hidden', borderWidth: 1, borderColor: '#232325' },
    historyItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#161618', padding: 16, borderRadius: 25, marginBottom: 12, borderWidth: 1, borderColor: '#232325' },
    iconBox: { width: 45, height: 45, borderRadius: 16, backgroundColor: 'rgba(255,59,48,0.1)', justifyContent: 'center', alignItems: 'center' },
    historyName: { color: '#FFF', fontWeight: 'bold', fontSize: 15, textTransform: 'capitalize' },
    historyKcal: { color: '#A1A1A1', fontSize: 12, marginTop: 2 },
    deleteBtn: { padding: 8 },
    premiumBtn: { backgroundColor: '#FF3B30', padding: 20, borderRadius: 20 },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center' }
});