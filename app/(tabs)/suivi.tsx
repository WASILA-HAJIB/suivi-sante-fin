import React, { useCallback, useEffect, useState, useMemo } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    ScrollView,
    StyleSheet,
    Text,
    Vibration,
    View,
    Switch,
    TouchableOpacity,
    Dimensions,
    StatusBar
} from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

// --- CONFIGURATION ---
const STORAGE_KEY = '@h_h_health_history';
const authToken = "DFLWPXyXCYlIODiqsttq3t8MOHNBMhU9"; 
const BLYNK_API_BASE_URL = "https://blynk.cloud/external/api/";
const ALERT_THRESHOLD_MS = 10 * 1000; 
const { width } = Dimensions.get('window');

type HistoryEntry = { state: number; time: string; timestamp: number };

// --- COMPOSANT GRAPHIC (TimeChart) ---
const TimeChart = ({ history }: { history: HistoryEntry[] }) => {
    const formatTime = (ms: number) => {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        return `${hours}h ${minutes}m`;
    };

    const { totalOnTime, totalOffTime } = useMemo(() => {
        let onTime = 0; let offTime = 0; const now = Date.now();
        if (history.length === 0) return { totalOnTime: 0, totalOffTime: 0 };
        const entries = [{ timestamp: now, state: history[0].state }, ...history];
        for (let i = 0; i < entries.length - 1; i++) {
            const duration = entries[i].timestamp - entries[i + 1].timestamp;
            if (entries[i + 1].state === 1) onTime += duration;
            else offTime += duration;
        }
        return { totalOnTime: onTime, totalOffTime: offTime };
    }, [history]);

    const totalTime = totalOnTime + totalOffTime;
    const onPercent = totalTime > 0 ? (totalOnTime / totalTime) * 100 : (history.length > 0 && history[0].state === 1 ? 100 : 0);
    const offPercent = 100 - onPercent;

    if (history.length < 2) return <Text style={styles.noChartText}>Données insuffisantes pour les stats.</Text>;

    return (
        <View style={styles.chartContainer}>
            <Text style={styles.cardTitle}>📊 Statistiques de Durée</Text>
            <View style={styles.chartBarWrapper}>
                <View style={[styles.onBar, { width: `${Math.max(onPercent, 2)}%` }]}>
                    <Text style={styles.barText}>{formatTime(totalOnTime)}</Text>
                </View>
                <View style={[styles.offBar, { width: `${Math.max(offPercent, 2)}%` }]}>
                    <Text style={styles.barText}>{formatTime(totalOffTime)}</Text>
                </View>
            </View>
            <View style={styles.legend}>
                <View style={styles.legendItem}><View style={[styles.dot, {backgroundColor: '#28A745'}]} /><Text style={styles.legendText}>Actif (ON)</Text></View>
                <View style={styles.legendItem}><View style={[styles.dot, {backgroundColor: '#DC3545'}]} /><Text style={styles.legendText}>Inactif (OFF)</Text></View>
            </View>
        </View>
    );
};

// --- COMPOSANT PRINCIPAL ---
export default function DeviceControl() {
    const router = useRouter();
    const [deviceStatus, setDeviceStatus] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(false);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [timeSinceLastChange, setTimeSinceLastChange] = useState<string>("0h 0m 0s");
    const [isAlertActive, setIsAlertActive] = useState<boolean>(false);

    // Initialisation & Chargement
    useEffect(() => {
        const loadSavedData = async () => {
            try {
                const saved = await AsyncStorage.getItem(STORAGE_KEY);
                if (saved) setHistory(JSON.parse(saved));
            } catch (e) { console.error(e); }
        };
        loadSavedData();
    }, []);

    // Timer de mise à jour en temps réel
    useEffect(() => {
        if (history.length > 0) {
            const timer = setInterval(() => {
                const elapsed = Date.now() - history[0].timestamp;
                const totalSeconds = Math.floor(elapsed / 1000);
                const h = Math.floor(totalSeconds / 3600);
                const m = Math.floor((totalSeconds % 3600) / 60);
                const s = totalSeconds % 60;
                setTimeSinceLastChange(`${h}h ${m}m ${s}s`);
            }, 1000);
            return () => clearInterval(timer);
        }
    }, [history]);

    // Système d'alerte Blynk
    useEffect(() => {
        const alertCheck = setInterval(() => {
            if (deviceStatus === 0) {
                setIsAlertActive(true);
                Vibration.vibrate([500, 200, 500]);
            }
        }, ALERT_THRESHOLD_MS);
        return () => clearInterval(alertCheck);
    }, [deviceStatus]);

    const toggleDevice = async (newState: boolean) => {
        setLoading(true);
        const stateNumber = newState ? 1 : 0;
        try {
            const res = await fetch(`${BLYNK_API_BASE_URL}update?token=${authToken}&v1=${stateNumber}`);
            if (res.ok) {
                setDeviceStatus(stateNumber);
                if (stateNumber === 1) setIsAlertActive(false);
                const newEntry = { state: stateNumber, time: new Date().toLocaleTimeString(), timestamp: Date.now() };
                const newHistory = [newEntry, ...history];
                setHistory(newHistory);
                await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newHistory));
            }
        } catch (e) {
            Alert.alert("Erreur", "Impossible de contacter le capteur.");
        } finally { setLoading(false); }
    };

    const clearHistory = () => {
        Alert.alert("Supprimer l'historique ?", "Cette action est irréversible.", [
            { text: "Annuler", style: "cancel" },
            { text: "Confirmer", style: "destructive", onPress: async () => {
                await AsyncStorage.removeItem(STORAGE_KEY);
                setHistory([]);
            }}
        ]);
    };

    return (
        <View style={styles.mainContainer}>
            <StatusBar barStyle="dark-content" />
            <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
                
                {/* Header Style */}
                <View style={styles.headerArea}>
                    <Text style={styles.brandTitle}>H&H</Text>
                    <Text style={styles.brandSubtitle}>HAJIB HEALTH</Text>
                    <View style={styles.statusBadge}>
                        <View style={[styles.statusDot, {backgroundColor: deviceStatus === 1 ? '#28A745' : '#DC3545'}]} />
                        <Text style={styles.statusBadgeText}>{deviceStatus === 1 ? 'SYSTÈME OK' : 'SYSTÈME ARRÊTÉ'}</Text>
                    </View>
                </View>

                {/* Sensor Image Card */}
                <View style={styles.imageContainer}>
                    <Image 
                        source={{ uri: 'https://plus.unsplash.com/premium_photo-1743278352775-250218de8473?w=500' }} 
                        style={styles.mainImage} 
                    />
                    {isAlertActive && (
                        <View style={styles.alertOverlay}>
                            <Text style={styles.alertText}>🚨 ALERTE CRITIQUE</Text>
                        </View>
                    )}
                </View>

                {/* Control Card */}
                <View style={styles.glassCard}>
                    <Text style={styles.cardLabel}>Contrôle du Capteur</Text>
                    <View style={styles.row}>
                        <View>
                            <Text style={[styles.statusMain, {color: deviceStatus === 1 ? '#28A745' : '#666'}]}>
                                {deviceStatus === 1 ? "Actif" : "En veille"}
                            </Text>
                            <Text style={styles.subLabel}>Blynk Virtual PIN V1</Text>
                        </View>
                        {loading ? <ActivityIndicator color="#007AFF" /> : (
                            <Switch 
                                value={deviceStatus === 1} 
                                onValueChange={toggleDevice}
                                trackColor={{ false: "#D1D1D6", true: "#34C759" }}
                                thumbColor="#FFF"
                                ios_backgroundColor="#D1D1D6"
                            />
                        )}
                    </View>
                </View>

                {/* Time Display Card */}
                <View style={[styles.timerCard, isAlertActive && styles.timerCardAlert]}>
                    <Text style={styles.timerLabel}>Temps écoulé en cet état :</Text>
                    <Text style={[styles.timerValue, isAlertActive && styles.timerValueAlert]}>{timeSinceLastChange}</Text>
                </View>

                {/* Stats Chart */}
                <TimeChart history={history} />

                {/* History Section */}
                <View style={styles.historySection}>
                    <View style={styles.historyHeader}>
                        <Text style={styles.cardTitle}>📜 Dernières activités</Text>
                        <TouchableOpacity onPress={clearHistory}>
                            <Text style={styles.clearBtn}>Effacer</Text>
                        </TouchableOpacity>
                    </View>
                    
                    <View style={styles.historyList}>
                        {history.length === 0 ? (
                            <Text style={styles.emptyText}>Aucune donnée enregistrée</Text>
                        ) : history.slice(0, 5).map((item, i) => (
                            <View key={i} style={styles.historyItem}>
                                <Text style={styles.historyTime}>{item.time}</Text>
                                <View style={[styles.stateTag, {backgroundColor: item.state === 1 ? '#E8F5E9' : '#FFEBEE'}]}>
                                    <Text style={{color: item.state === 1 ? '#2E7D32' : '#C62828', fontSize: 10, fontWeight: 'bold'}}>
                                        {item.state === 1 ? 'DÉMARRAGE' : 'ARRÊT'}
                                    </Text>
                                </View>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Action Buttons */}
                <TouchableOpacity style={styles.homeBtn} onPress={() => router.push('/home')}>
                    <Text style={styles.homeBtnText}>🏠 Retour au Tableau de Bord</Text>
                </TouchableOpacity>

            </ScrollView>
        </View>
    );
}

// --- STYLES PREMIUM ---
const styles = StyleSheet.create({
    mainContainer: { flex: 1, backgroundColor: '#F8F9FB' },
    scrollContent: { padding: 24, paddingTop: 60, alignItems: 'center' },
    
    // Header
    headerArea: { alignItems: 'center', marginBottom: 30 },
    brandTitle: { fontSize: 32, fontWeight: '900', color: '#1A1A1A', letterSpacing: 2 },
    brandSubtitle: { fontSize: 12, fontWeight: '600', color: '#007AFF', marginTop: -5, letterSpacing: 4 },
    statusBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, marginTop: 15, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5 },
    statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
    statusBadgeText: { fontSize: 10, fontWeight: 'bold', color: '#666' },

    // Image Card
    imageContainer: { width: 200, height: 200, borderRadius: 100, padding: 10, backgroundColor: '#FFF', elevation: 10, shadowColor: '#007AFF', shadowOpacity: 0.2, shadowRadius: 15, marginBottom: 30, position: 'relative' },
    mainImage: { width: '100%', height: '100%', borderRadius: 100 },
    alertOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(220, 53, 69, 0.4)', borderRadius: 100, justifyContent: 'center', alignItems: 'center' },
    alertText: { color: '#FFF', fontWeight: '900', fontSize: 12 },

    // Cards General
    glassCard: { width: '100%', backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 16, elevation: 3, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: {width: 0, height: 4} },
    row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
    cardLabel: { fontSize: 12, fontWeight: '700', color: '#A0A0A0', textTransform: 'uppercase' },
    cardTitle: { fontSize: 16, fontWeight: '800', color: '#1A1A1A' },
    statusMain: { fontSize: 24, fontWeight: '900' },
    subLabel: { fontSize: 11, color: '#A0A0A0' },

    // Timer Card
    timerCard: { width: '100%', backgroundColor: '#1A1A1A', borderRadius: 24, padding: 20, marginBottom: 16, alignItems: 'center' },
    timerCardAlert: { backgroundColor: '#FFEBEE', borderWidth: 2, borderColor: '#DC3545' },
    timerLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginBottom: 5 },
    timerValue: { color: '#FFF', fontSize: 32, fontWeight: '900', fontVariant: ['tabular-nums'] },
    timerValueAlert: { color: '#DC3545' },

    // Chart Style
    chartContainer: { width: '100%', backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 16, elevation: 3 },
    chartBarWrapper: { flexDirection: 'row', height: 40, borderRadius: 12, overflow: 'hidden', marginTop: 15, backgroundColor: '#F0F0F0' },
    onBar: { backgroundColor: '#28A745', justifyContent: 'center', alignItems: 'center' },
    offBar: { backgroundColor: '#DC3545', justifyContent: 'center', alignItems: 'center' },
    barText: { color: '#FFF', fontSize: 10, fontWeight: '900' },
    legend: { flexDirection: 'row', marginTop: 15, justifyContent: 'center' },
    legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 10 },
    dot: { width: 8, height: 8, borderRadius: 4, marginRight: 5 },
    legendText: { fontSize: 11, color: '#666', fontWeight: '600' },
    noChartText: { color: '#A0A0A0', fontSize: 12, marginVertical: 20 },

    // History
    historySection: { width: '100%', backgroundColor: '#FFF', borderRadius: 24, padding: 20, marginBottom: 25 },
    historyHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
    clearBtn: { color: '#DC3545', fontWeight: '700', fontSize: 12 },
    historyList: { gap: 10 },
    historyItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F0F0F0' },
    historyTime: { fontSize: 13, color: '#444', fontWeight: '500' },
    stateTag: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
    emptyText: { textAlign: 'center', color: '#A0A0A0', fontSize: 12, padding: 10 },

    // Footer Button
    homeBtn: { width: '100%', backgroundColor: '#007AFF', borderRadius: 20, paddingVertical: 18, elevation: 5, shadowColor: '#007AFF', shadowOpacity: 0.3, shadowRadius: 10 },
    homeBtnText: { color: '#FFF', fontWeight: '800', textAlign: 'center', fontSize: 16 }
});