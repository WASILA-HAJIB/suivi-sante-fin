import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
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
} from 'react-native';

// --- CONFIGURATION DE BASE ---
const authToken = "DFLWPXyXCYlIODiqsttq3t8MOHNBMhU9"; 
const virtualPin = "V1"; 
const pinNumber = virtualPin.substring(1); 
const BLYNK_API_BASE_URL = "https://blynk.cloud/external/api/";
const ALERT_THRESHOLD_MS = 10 * 1000; // 10 secondes
const { width } = Dimensions.get('window');
const Stack = createNativeStackNavigator();


// --- TYPES ---
type HistoryEntry = { state: number; time: string; timestamp: number };

// --- COULEURS ET SHADOW ---
const BASE_COLOR = '#F5F8FA';
const ACCENT_COLOR = '#007AFF';
const TEXT_COLOR = '#333C4E';
const SHADOW_LIGHT = 'rgba(255,255,255,0.7)';
const SHADOW_DARK = 'rgba(174,174,192,0.4)';

const neumorphismShadow = { shadowColor: SHADOW_DARK, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 0.5, shadowRadius: 10, elevation: 10 };
const neumorphismInnerShadow = { shadowColor: SHADOW_LIGHT, shadowOffset: { width: -2, height: -2 }, shadowOpacity: 0.8, shadowRadius: 3 };

// --- COMPOSANT DIAGRAMME ---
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

    if (history.length < 2) return <Text style={chartStyles.noChartText}>Historique insuffisant pour les statistiques de durée.</Text>;

    return (
        <View style={chartStyles.chartContainer}>
            <Text style={chartStyles.chartTitle}>⏱️ Durée d'Activation Cumulée</Text>
            <View style={chartStyles.chartBar}>
                <View style={[chartStyles.onBar, { width: `${Math.max(onPercent, 0)}%` }]}>
                    <Text style={chartStyles.barText}>ON ({formatTime(totalOnTime)})</Text>
                </View>
                <View style={[chartStyles.offBar, { width: `${Math.max(offPercent, 0)}%` }]}>
                    <Text style={chartStyles.barText}>OFF ({formatTime(totalOffTime)})</Text>
                </View>
            </View>
        </View>
    );
};

// --- COMPOSANT PRINCIPAL ---
export default function DeviceControl({ navigation }: any) {
    const [deviceStatus, setDeviceStatus] = useState<number>(0);
    const [loading, setLoading] = useState<boolean>(false);
    const [history, setHistory] = useState<HistoryEntry[]>([]);
    const [timeSinceLastChange, setTimeSinceLastChange] = useState<string>("Inconnu");
    const [elapsedMs, setElapsedMs] = useState<number>(0);
    const [isAlertActive, setIsAlertActive] = useState<boolean>(false);

    const formatElapsedTime = useCallback((ms: number) => {
        const totalSeconds = Math.floor(ms / 1000);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        setElapsedMs(ms);
        return `${hours}h ${minutes}m ${seconds}s`;
    }, []);

    // Timer depuis le dernier changement
    useEffect(() => {
        if (history.length > 0) {
            const interval = setInterval(() => {
                const lastTimestamp = history[0].timestamp;
                const elapsed = Date.now() - lastTimestamp;
                setTimeSinceLastChange(formatElapsedTime(elapsed));
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [history, formatElapsedTime]);

    // Notification répétée toutes les 10 secondes si OFF
    useEffect(() => {
        const alertInterval = setInterval(() => {
            if (deviceStatus === 0) {
                setIsAlertActive(true);
                Alert.alert(
                    "🔴 ALERTE CRITIQUE",
                    "L'équipement est resté éteint depuis plus de 10 secondes.",
                    [{ text: "OK", onPress: () => { setIsAlertActive(false); Vibration.cancel(); } }]
                );
                Vibration.vibrate([1000, 500, 1000]);
            }
        }, ALERT_THRESHOLD_MS);
        return () => clearInterval(alertInterval);
    }, [deviceStatus]);

    const loadHistory = async () => {
        const now = Date.now();
        const mockHistory: HistoryEntry[] = [
            { state: 1, time: new Date(now - 3600000).toLocaleTimeString(), timestamp: now - 3600000 },
            { state: 0, time: new Date(now - 7200000).toLocaleTimeString(), timestamp: now - 7200000 },
            { state: 1, time: new Date(now - 9000000).toLocaleTimeString(), timestamp: now - 9000000 },
        ];
        setHistory(mockHistory);
    };

    const saveHistory = async (newHistory: HistoryEntry[]) => {};
    const clearHistory = async () => setHistory([]);
    const fetchDeviceStatus = async () => {};

    const toggleDevice = async (newState: boolean) => {
        setLoading(true);
        const stateNumber = newState ? 1 : 0;
        if (stateNumber === 1 && isAlertActive) { Vibration.cancel(); setIsAlertActive(false); }
        try {
            const response = await fetch(`${BLYNK_API_BASE_URL}update?token=${authToken}&v${pinNumber}=${stateNumber}`);
            if (response.ok) {
                setDeviceStatus(stateNumber);
                const now = new Date();
                const entry: HistoryEntry = { state: stateNumber, time: now.toLocaleTimeString(), timestamp: now.getTime() };
                setHistory(prev => { const newHistory = [entry, ...prev]; saveHistory(newHistory); return newHistory; });
                setTimeSinceLastChange("0h 0m 0s");
            } else Alert.alert("Erreur", `Échec de l'envoi de la commande (Code: ${response.status})`);
        } catch { Alert.alert("Erreur Réseau", "Impossible de changer l'état du device."); }
        finally { setLoading(false); }
    };

    useEffect(() => { loadHistory(); fetchDeviceStatus(); }, []);

    // Styles dynamiques
    const dynamicStyles = useMemo(() => StyleSheet.create({
        statusTextActive: { marginRight: 10, fontSize: 16, fontWeight: 'bold', color: '#28A745' },
        statusTextInactive: { marginRight: 10, fontSize: 16, fontWeight: 'bold', color: '#DC3545' },
        historyEntryStateOn: { fontSize: 14, fontWeight: 'bold', color: '#28A745' },
        historyEntryStateOff: { fontSize: 14, fontWeight: 'bold', color: '#DC3545' }
    }), []);

    return (
        <View style={styles.container}>
            <ScrollView contentContainerStyle={styles.scrollContent}>

                <View style={styles.header}>
                    <Text style={styles.badgeText}>H&H Hajib Health</Text>
                </View>

                <Text style={[styles.title, isAlertActive && styles.alertTitle]}>
                    {isAlertActive ? "🚨 ALERTE CRITIQUE 🚨" : "Contrôle Capteur Diabétique"}
                </Text>

                <View style={styles.imageCard}>
                    <Image
                        source={{ uri: 'https://plus.unsplash.com/premium_photo-1743278352775-250218de8473?w=500&auto=format&fit=crop&q=60' }}
                        style={styles.sensorImage}
                    />
                </View>

                <View style={styles.switchCard}>
                    <Text style={styles.switchLabel}>Statut du Dispositif</Text>
                    <View style={styles.switchControl}>
                        {loading ? <ActivityIndicator size="small" color={ACCENT_COLOR} style={{marginRight: 15}} /> :
                            <Text style={deviceStatus === 1 ? dynamicStyles.statusTextActive : dynamicStyles.statusTextInactive}>
                                {deviceStatus === 1 ? "ACTIF" : "INACTIF"}
                            </Text>
                        }
                        <Switch
                            value={deviceStatus === 1}
                            onValueChange={toggleDevice}
                            trackColor={{ false: "#BCC5D6", true: "#A9E3A5" }}
                            thumbColor={deviceStatus === 1 ? "#28A745" : "#DC3545"}
                            ios_backgroundColor="#BCC5D6"
                            disabled={loading}
                        />
                    </View>
                </View>

                <View style={[styles.statusCard, isAlertActive && styles.alertBackground]}>
                    <Text style={styles.timeElapsedText}>
                        Durée en état **{deviceStatus === 1 ? "ON" : "OFF"}** :
                    </Text>
                    <Text style={[styles.timeElapsedValue, isAlertActive && styles.timeElapsedAlert]}>
                        {timeSinceLastChange}
                    </Text>
                </View>

                <TimeChart history={history} />

                <View style={styles.historyCard}>
                    <Text style={styles.historyTitle}>Historique des Activations ({history.length} entrées) :</Text>
                    <ScrollView style={styles.historyContainer}>
                        {history.length === 0 ? <Text style={styles.noHistoryText}>Aucun changement enregistré.</Text> :
                            history.map((entry, index) => (
                                <View key={index} style={styles.historyEntry}>
                                    <Text style={styles.historyEntryTime}>{entry.time}</Text>
                                    <Text style={entry.state === 1 ? dynamicStyles.historyEntryStateOn : dynamicStyles.historyEntryStateOff}>
                                        {entry.state === 1 ? "✅ ON" : "❌ OFF"}
                                    </Text>
                                </View>
                            ))
                        }
                    </ScrollView>
                    <TouchableOpacity style={styles.resetButton} onPress={clearHistory}>
                        <Text style={styles.resetText}>🗑️ Effacer l'Historique</Text>
                    </TouchableOpacity>

                    {/* Bouton Accueil */}
                    <TouchableOpacity style={styles.homeButton} onPress={() => Alert.alert("Retour Accueil", "Ici tu peux gérer la navigation manuellement")}>
    <Text style={styles.homeText}>🏠 Retour Accueil</Text>
</TouchableOpacity>

                </View>

            </ScrollView>
        </View>
    );
}

// --- STYLES ---
const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: BASE_COLOR },
    scrollContent: { padding: 25, paddingTop: 60, alignItems: 'center' },

    header: { position: 'absolute', top: 15, right: 15, backgroundColor: ACCENT_COLOR, paddingVertical: 7, paddingHorizontal: 15, borderRadius: 30, ...neumorphismShadow },
    badgeText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },

    title: { fontSize: 28, marginBottom: 30, fontWeight: '900', color: TEXT_COLOR, textAlign: 'center' },
    alertTitle: { color: '#DC3545', textShadowColor: 'rgba(255,0,0,0.5)', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 8 },

    imageCard: { width: 250, height: 250, borderRadius: 25, overflow: 'hidden', marginBottom: 35, ...neumorphismShadow },
    sensorImage: { width: '100%', height: '100%', borderRadius: 25 },

    switchCard: { width: '100%', backgroundColor: BASE_COLOR, borderRadius: 25, padding: 25, marginBottom: 25, ...neumorphismShadow, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    switchLabel: { fontSize: 18, fontWeight: '600', color: TEXT_COLOR },
    switchControl: { flexDirection: 'row', alignItems: 'center' },

    statusCard: { width: '100%', backgroundColor: BASE_COLOR, borderRadius: 25, paddingVertical: 25, marginBottom: 25, ...neumorphismShadow, alignItems: 'center' },
    timeElapsedText: { fontSize: 16, color: '#64748B', marginBottom: 5, fontWeight: '500' },
    timeElapsedValue: { fontSize: 30, fontWeight: '900', color: ACCENT_COLOR },
    timeElapsedAlert: { color: '#DC3545', fontWeight: '900' },
    alertBackground: { backgroundColor: '#FFEBEA', borderColor: '#DC3545', borderWidth: 1, ...neumorphismInnerShadow },

    historyCard: { width: '100%', backgroundColor: BASE_COLOR, borderRadius: 25, padding: 25, marginBottom: 25, ...neumorphismShadow },
    historyTitle: { fontSize: 20, marginBottom: 15, fontWeight: '700', color: TEXT_COLOR },
    historyContainer: { maxHeight: 180, paddingHorizontal: 5 },
    historyEntry: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
    historyEntryTime: { fontSize: 14, color: '#64748B' },
    noHistoryText: { textAlign: 'center', color: '#94A3B8', fontStyle: 'italic', padding: 10 },

    resetButton: { marginTop: 20, backgroundColor: '#DC3545', paddingVertical: 15, borderRadius: 30, width: '100%', ...neumorphismShadow },
    resetText: { color: '#fff', fontWeight: 'bold', fontSize: 17, textAlign: 'center' },

    homeButton: { marginTop: 15, backgroundColor: ACCENT_COLOR, paddingVertical: 15, borderRadius: 30, width: '100%', ...neumorphismShadow },
    homeText: { color: '#fff', fontWeight: 'bold', fontSize: 17, textAlign: 'center' },
});

// --- STYLES DIAGRAMME ---
const chartStyles = StyleSheet.create({
    chartContainer: { width: '100%', padding: 20, backgroundColor: BASE_COLOR, borderRadius: 25, marginBottom: 25, ...neumorphismShadow },
    chartTitle: { fontSize: 16, fontWeight: '700', color: TEXT_COLOR, marginBottom: 10, textAlign: 'left' },
    chartBar: { flexDirection: 'row', height: 30, borderRadius: 8, overflow: 'hidden', backgroundColor: '#E2E8F0' },
    onBar: { backgroundColor: '#28A745', justifyContent: 'center', alignItems: 'center', minWidth: 50 },
    offBar: { backgroundColor: '#DC3545', justifyContent: 'center', alignItems: 'center', minWidth: 50 },
    barText: { color: '#fff', fontSize: 10, fontWeight: 'bold', paddingHorizontal: 5 },
    noChartText: { textAlign: 'center', color: '#94A3B8', fontStyle: 'italic', padding: 10 },
});
