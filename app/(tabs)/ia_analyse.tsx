import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Dimensions, TouchableOpacity, TextInput, Alert, useColorScheme, StatusBar, Linking } from 'react-native';
import { db } from '../../config/firebase'; 
import { collection, query, orderBy, limit, onSnapshot, addDoc, serverTimestamp } from "firebase/firestore";
import { LineChart } from "react-native-chart-kit";
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';

const screenWidth = Dimensions.get("window").width;

export default function AIAnalyse() {
    const router = useRouter();
    const isDark = useColorScheme() === 'dark';

    const [loading, setLoading] = useState(true);
    const [dataPoints, setDataPoints] = useState<any[]>([]);
    const [inputValue, setInputValue] = useState('');

    const theme = {
        bg: isDark ? '#000000' : '#F2F2F7',
        card: isDark ? '#1C1C1E' : '#FFFFFF',
        text: isDark ? '#FFFFFF' : '#000000',
        subText: isDark ? '#8E8E93' : '#636366',
        border: isDark ? '#2C2C2E' : '#E5E5EA',
        accent: '#007AFF',
        danger: '#FF3B30',
        warning: '#FF9500',
        success: '#34C759',
        purple: '#AF52DE'
    };

    useEffect(() => {
        const q = query(collection(db, "measures"), orderBy("timestamp", "desc"), limit(10));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data: any[] = [];
            snapshot.forEach((doc) => {
                const val = doc.data().value;
                if (val !== undefined) {
                    data.push({
                        value: parseFloat(val),
                        time: doc.data().timestamp?.seconds ? new Date(doc.data().timestamp.seconds * 1000) : new Date()
                    });
                }
            });
            setDataPoints(data.reverse());
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    const sendWhatsAppAlert = (val: number, type: string) => {
        const msg = `🚨 ALERTE H&H ENGINE 🚨\n\nÉtat : ${type}\nValeur actuelle : ${val} mg/dL\nBesoin d'une assistance immédiate.`;
        Linking.openURL(`whatsapp://send?text=${encodeURIComponent(msg)}`);
    };

    const analysis = useMemo(() => {
        if (dataPoints.length < 2) return null;
        
        const current = dataPoints[dataPoints.length - 1].value;
        const values = dataPoints.map(d => d.value);

        // 1. ÉTAT ACTUEL (Basé uniquement sur la saisie)
        let curCfg = { label: "STABLE", color: theme.success, msg: "Glycémie normale", icon: "checkmark-circle", isCritical: false };
        if (current < 70) curCfg = { label: "HYPO", color: theme.danger, msg: "Glycémie trop basse !", icon: "flash", isCritical: true };
        else if (current > 250) curCfg = { label: "CRITIQUE", color: theme.purple, msg: "Hyperglycémie sévère", icon: "alert-circle", isCritical: true };
        else if (current > 180) curCfg = { label: "HAUSSE", color: theme.warning, msg: "Glycémie élevée", icon: "trending-up", isCritical: false };

        // 2. PRÉDICTION IA (Couleur indépendante)
        const n = dataPoints.length;
        let sX=0, sY=0, sXY=0, sXX=0;
        dataPoints.forEach((p, i) => { sX+=i; sY+=p.value; sXY+=i*p.value; sXX+=i*i; });
        const predicted = Math.round(((n*sXY - sX*sY) / (n*sXX - sX*sX)) * n + (sY - ((n*sXY - sX*sY) / (n*sXX - sX*sX)) * sX) / n);
        
        let predColor = theme.success;
        if (predicted < 75) predColor = theme.danger;
        else if (predicted > 180) predColor = theme.warning;

        // 3. STATISTIQUES (HbA1c & Temps Cible)
        const avg = values.reduce((a, b) => a + b, 0) / values.length;
        const hba1c = (avg + 46.7) / 28.7;
        const tir = (values.filter(v => v >= 70 && v <= 180).length / values.length) * 100;

        return { current, curCfg, predicted, predColor, hba1c, tir, values };
    }, [dataPoints]);

    return (
        <View style={{ flex: 1, backgroundColor: theme.bg }}>
            <StatusBar barStyle={isDark ? "light-content" : "dark-content"} />
            
            {/* Header */}
            <View style={[styles.header, { backgroundColor: theme.card, borderBottomColor: theme.border }]}>
                <TouchableOpacity onPress={() => router.push('/home')}><Ionicons name="chevron-back" size={28} color={theme.text}/></TouchableOpacity>
                <Text style={[styles.headerTitle, { color: theme.text }]}>H&H <Text style={{color: theme.accent}}>ENGINE AI</Text></Text>
                <TouchableOpacity onPress={() => analysis && sendWhatsAppAlert(analysis.current, analysis.curCfg.label)}>
                    <Ionicons name="logo-whatsapp" size={28} color="#25D366"/>
                </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 }}>
                {/* Saisie Rapide */}
                <View style={[styles.inputContainer, { backgroundColor: theme.card, borderColor: theme.border }]}>
                    <TextInput 
                        style={[styles.input, { color: theme.text }]}
                        placeholder="Nouveau relevé..."
                        placeholderTextColor={theme.subText}
                        keyboardType="numeric"
                        value={inputValue}
                        onChangeText={setInputValue}
                    />
                    <TouchableOpacity onPress={async () => {
                        if(!inputValue) return;
                        await addDoc(collection(db, "measures"), { value: parseFloat(inputValue), timestamp: serverTimestamp() });
                        setInputValue('');
                    }} style={[styles.addBtn, { backgroundColor: theme.accent }]}>
                        <Text style={styles.addBtnText}>ANALYSER</Text>
                    </TouchableOpacity>
                </View>

                {loading ? <ActivityIndicator size="large" color={theme.accent} /> : analysis && (
                    <>
                        {/* Notification WhatsApp si critique */}
                        {analysis.curCfg.isCritical && (
                            <TouchableOpacity style={[styles.sosBtn, { backgroundColor: theme.danger }]} onPress={() => sendWhatsAppAlert(analysis.current, analysis.curCfg.label)}>
                                <Ionicons name="logo-whatsapp" size={20} color="#FFF" />
                                <Text style={styles.sosBtnText}>ENVOYER ALERTE URGENCE</Text>
                            </TouchableOpacity>
                        )}

                        {/* Carte État Actuel */}
                        <View style={[styles.heroCard, { backgroundColor: analysis.curCfg.color + '15', borderColor: analysis.curCfg.color }]}>
                            <View style={styles.rowBetween}>
                                <Text style={[styles.miniLabel, { color: analysis.curCfg.color }]}>ACTUELLEMENT</Text>
                                <View style={[styles.badge, { backgroundColor: analysis.curCfg.color }]}>
                                    <Text style={styles.badgeText}>{analysis.curCfg.label}</Text>
                                </View>
                            </View>
                            <Text style={[styles.bigVal, { color: theme.text }]}>{analysis.current}<Text style={styles.unit}> mg/dL</Text></Text>
                            <View style={styles.infoRow}>
                                <Ionicons name={analysis.curCfg.icon as any} size={22} color={analysis.curCfg.color} />
                                <Text style={[styles.infoText, { color: theme.text }]}>{analysis.curCfg.msg}</Text>
                            </View>
                        </View>

                        {/* Bloc Prédiction */}
                        <View style={[styles.predictBox, { backgroundColor: theme.card, borderLeftColor: analysis.predColor }]}>
                            <View>
                                <Text style={styles.miniLabel}>PRÉDICTION À +30 MIN</Text>
                                <Text style={[styles.predictVal, { color: theme.text }]}>{analysis.predicted} mg/dL</Text>
                            </View>
                            <Ionicons name="trending-up" size={30} color={analysis.predColor} />
                        </View>

                        {/* Statistiques HbA1c et Temps Cible */}
                        <View style={styles.grid}>
                            <View style={[styles.gridItem, { backgroundColor: theme.card }]}>
                                <Text style={styles.miniLabel}>EST. HbA1c</Text>
                                <Text style={[styles.gridVal, { color: theme.purple }]}>{analysis.hba1c.toFixed(1)}%</Text>
                            </View>
                            <View style={[styles.gridItem, { backgroundColor: theme.card }]}>
                                <Text style={styles.miniLabel}>TEMPS CIBLE</Text>
                                <Text style={[styles.gridVal, { color: theme.success }]}>{analysis.tir.toFixed(0)}%</Text>
                            </View>
                        </View>

                        {/* Courbe Finale avec Chiffres */}
                        <Text style={[styles.sectionTitle, { color: theme.text }]}>Tendance Historique</Text>
                        <View style={[styles.chartCard, { backgroundColor: theme.card }]}>
                            <LineChart
                                data={{ labels: [], datasets: [{ data: analysis.values }] }}
                                width={screenWidth - 60} height={180}
                                chartConfig={{
                                    backgroundGradientFrom: theme.card, backgroundGradientTo: theme.card,
                                    color: () => theme.accent, labelColor: () => "transparent",
                                    propsForDots: { r: "5", strokeWidth: "2", stroke: theme.accent }
                                }}
                                renderDotContent={({ x, y, index }) => (
                                    <Text key={index} style={{ position: 'absolute', top: y - 22, left: x - 10, fontSize: 10, fontWeight: '900', color: theme.text }}>
                                        {analysis.values[index]}
                                    </Text>
                                )}
                                bezier style={{ borderRadius: 20 }}
                            />
                        </View>
                    </>
                )}
            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, borderBottomWidth: 1 },
    headerTitle: { fontSize: 18, fontWeight: '900' },
    inputContainer: { flexDirection: 'row', borderRadius: 20, height: 60, borderWidth: 1.5, marginBottom: 20, alignItems: 'center', overflow: 'hidden' },
    input: { flex: 1, paddingHorizontal: 20, fontSize: 16, fontWeight: '700' },
    addBtn: { height: '100%', paddingHorizontal: 20, justifyContent: 'center' },
    addBtnText: { color: '#FFF', fontWeight: '900', fontSize: 12 },
    sosBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 15, borderRadius: 20, marginBottom: 20, elevation: 5 },
    sosBtnText: { color: '#FFF', fontWeight: '900', marginLeft: 10, fontSize: 13 },
    heroCard: { borderRadius: 30, padding: 25, marginBottom: 20, borderWidth: 1 },
    rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    miniLabel: { fontSize: 10, fontWeight: '900', color: '#8E8E93', letterSpacing: 0.5 },
    badge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
    badgeText: { color: '#FFF', fontWeight: '900', fontSize: 10 },
    bigVal: { fontSize: 55, fontWeight: '900', marginVertical: 8 },
    unit: { fontSize: 20, color: '#8E8E93' },
    infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
    infoText: { marginLeft: 10, fontWeight: '700', fontSize: 15 },
    predictBox: { flexDirection: 'row', padding: 25, borderRadius: 25, borderLeftWidth: 10, marginBottom: 20, justifyContent: 'space-between', alignItems: 'center', elevation: 3 },
    predictVal: { fontSize: 32, fontWeight: '900', marginTop: 5 },
    grid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
    gridItem: { width: '48%', padding: 20, borderRadius: 25, elevation: 2 },
    gridVal: { fontSize: 26, fontWeight: '900', marginTop: 5 },
    sectionTitle: { fontSize: 17, fontWeight: '900', marginBottom: 15 },
    chartCard: { borderRadius: 30, padding: 15, alignItems: 'center', elevation: 2, marginBottom: 30 }
});