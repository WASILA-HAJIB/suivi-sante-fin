import React, { useState, useEffect } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  ScrollView, 
  Alert, 
  ActivityIndicator, 
  Dimensions,
  StatusBar,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router'; // Import du router

// --- CONFIGURATION FIREBASE ---
import { db } from '../../config/firebase'; 
import { collection, query, getDocs, orderBy, limit } from 'firebase/firestore';

const { width } = Dimensions.get('window');

type HealthValues = number[];

export default function HealthReport() {
  const router = useRouter(); // Initialisation du router
  const [loadingStress, setLoadingStress] = useState(false);
  const [loadingRepas, setLoadingRepas] = useState(false);
  const [loadingDiabete, setLoadingDiabete] = useState(false);
  const [stats, setStats] = useState({ avgStress: 0, totalMeasures: 0, totalRepas: 0 });
  
  const [chartData, setChartData] = useState<{
    stress: HealthValues;
    glucose: HealthValues;
    calories: HealthValues;
  }>({ stress: [], glucose: [], calories: [] });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const stressSnap = await getDocs(query(collection(db, "stress_history"), orderBy("createdAt", "desc"), limit(6)));
        const measuresSnap = await getDocs(collection(db, "measures"));
        const repasSnap = await getDocs(collection(db, "historique_repas"));
        
        const sVals = stressSnap.docs.map(d => d.data().score || 0).reverse();
        const gVals = measuresSnap.docs.slice(-6).map(d => d.data().glucose || d.data().value || 0);
        const cVals = repasSnap.docs.slice(-6).map(d => d.data().calories || d.data().cal || 0);

        setChartData({ stress: sVals, glucose: gVals, calories: cVals });

        let totalS = 0;
        stressSnap.forEach(d => { totalS += (d.data().score || 0); });
        
        setStats({
          avgStress: stressSnap.empty ? 0 : Math.round(totalS / stressSnap.docs.length),
          totalMeasures: measuresSnap.size,
          totalRepas: repasSnap.size
        });
      } catch (e) { console.log("Erreur:", e); }
    };
    fetchData();
  }, []);

  // --- COMPOSANT GRAPHIQUE CIRCULAIRE FUTURISTE ---
  const CircularChart = ({ value, color, label, unit, max }: { value: number, color: string, label: string, unit: string, max: number }) => {
    const progress = Math.min(value / max, 1);
    return (
      <View style={[styles.chartContainer, { borderLeftColor: color }]}>
        <View style={styles.circularWrapper}>
          <View style={[styles.circleBase, { borderColor: color + '20' }]}>
            <View style={[styles.activeProgress, { 
                borderColor: color, 
                borderTopColor: 'transparent',
                borderRightColor: 'transparent',
                transform: [{ rotate: `${progress * 360}deg` }] 
            }]} />
            <View style={styles.centerTextContainer}>
              <Text style={[styles.valueText, { color }]}>{value}</Text>
              <Text style={styles.unitText}>{unit}</Text>
            </View>
          </View>
        </View>
        <View style={styles.infoWrapper}>
          <Text style={styles.labelHeader}>{label}</Text>
          <View style={styles.statusBadge}>
            <Ionicons name="radio-button-on" size={12} color={color} style={{marginRight: 5}} />
            <Text style={styles.subLabel}>Analyse en temps réel</Text>
          </View>
        </View>
      </View>
    );
  };

  // --- LOGIQUE GÉNÉRATION PDF ---
  const generateStressPDF = async () => {
    setLoadingStress(true);
    try {
      const q = query(collection(db, "stress_history"), orderBy("createdAt", "desc"), limit(30));
      const snap = await getDocs(q);
      let rows = "";
      snap.forEach(doc => {
        const d = doc.data();
        const date = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleString('fr-FR') : "N/C";
        rows += `<tr><td style="padding:12px; border-bottom:1px solid #EEE;">${date}</td><td style="padding:12px; border-bottom:1px solid #EEE; font-weight:bold; color:#007AFF;">${d.score}%</td></tr>`;
      });
      const html = `<html><body style="font-family:Arial;padding:40px;"><h1 style="color:#007AFF;">Bilan Stress - Wasila</h1><table style="width:100%;border-collapse:collapse;">${rows}</table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) { Alert.alert("Erreur PDF"); } finally { setLoadingStress(false); }
  };

  const generateDiabetePDF = async () => {
    setLoadingDiabete(true);
    try {
      const snap = await getDocs(collection(db, "measures"));
      let tableRows = "";
      let index = 1;
      snap.forEach((doc) => {
        const d = doc.data();
        tableRows += `<tr style="border-bottom:1px solid #EEE;"><td style="padding:15px;">${index}</td><td style="padding:15px; color:#FF3B30; font-weight:bold;">${d.glucose || d.value} mg/dL</td></tr>`;
        index++;
      });
      const html = `<html><body style="font-family:Arial;padding:50px;"><h1 style="color:#FF3B30;">Analyse Glycémique</h1><table style="width:100%; border-collapse:collapse;">${tableRows}</table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) { Alert.alert("Erreur PDF"); } finally { setLoadingDiabete(false); }
  };

  const generateRepasPDF = async () => {
    setLoadingRepas(true);
    try {
      const snap = await getDocs(collection(db, "historique_repas"));
      let rows = "";
      let index = 1;
      snap.forEach((doc) => {
        const d = doc.data();
        rows += `<tr style="border-bottom:1px solid #EEE;"><td style="padding:12px;">${index}</td><td style="padding:12px; font-weight:bold; color:#34C759;">${d.calories || d.cal} kcal</td></tr>`;
        index++;
      });
      const html = `<html><body style="font-family:Arial;padding:40px;"><h1 style="color:#34C759;">Bilan Énergétique</h1><table style="width:100%; border-collapse:collapse;">${rows}</table></body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (e) { Alert.alert("Erreur PDF"); } finally { setLoadingRepas(false); }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* --- HEADER --- */}
        <View style={styles.headerCard}>
          <View style={styles.topRow}>
            <View>
                <Text style={styles.brand}>BIOSCANNER <Text style={{color:'#4facfe'}}>PREMIUM</Text></Text>
                <Text style={styles.mainTitle}>Dashboard</Text>
            </View>
            <TouchableOpacity style={styles.profileGlow}>
                <Ionicons name="person-circle" size={45} color="#FFF" />
            </TouchableOpacity>
          </View>

          <Text style={styles.welcomeText}>Bonjour, <Text style={{fontWeight: '900'}}>Wasila</Text> 👋</Text>
          
          <View style={styles.glassStats}>
            <View style={styles.glassItem}>
               <Ionicons name="heart" size={18} color="#4facfe" />
               <Text style={styles.glassVal}>{stats.avgStress}%</Text>
               <Text style={styles.glassLab}>Stress</Text>
            </View>
            <View style={styles.glassSeparator} />
            <View style={styles.glassItem}>
               <Ionicons name="analytics" size={18} color="#ff4b2b" />
               <Text style={styles.glassVal}>{stats.totalMeasures}</Text>
               <Text style={styles.glassLab}>Analyses</Text>
            </View>
            <View style={styles.glassSeparator} />
            <View style={styles.glassItem}>
               <Ionicons name="restaurant" size={18} color="#43e97b" />
               <Text style={styles.glassVal}>{stats.totalRepas}</Text>
               <Text style={styles.glassLab}>Repas</Text>
            </View>
          </View>
        </View>

        <View style={styles.listContainer}>
          <Text style={styles.sectionTitle}>Indicateurs de Santé</Text>

          <CircularChart value={chartData.stress[chartData.stress.length - 1] || 0} color="#00c6ff" label="Vitesse HRV" unit="%" max={100} />
          <TouchableOpacity style={[styles.wowBtn, styles.shadowBlue]} onPress={generateStressPDF}>
            <View style={[styles.iconCircle, {backgroundColor: '#00c6ff20'}]}><Ionicons name="pulse" size={24} color="#00c6ff" /></View>
            <View style={styles.btnInfo}><Text style={styles.btnTitle}>Exporter Rapport Stress</Text></View>
            {loadingStress ? <ActivityIndicator color="#00c6ff" /> : <Ionicons name="cloud-download" size={24} color="#00c6ff" />}
          </TouchableOpacity>

          <CircularChart value={chartData.glucose[chartData.glucose.length - 1] || 0} color="#ff4b2b" label="Taux Glucose" unit="mg/dL" max={200} />
          <TouchableOpacity style={[styles.wowBtn, styles.shadowRed]} onPress={generateDiabetePDF}>
            <View style={[styles.iconCircle, {backgroundColor: '#ff4b2b20'}]}><Ionicons name="water" size={24} color="#ff4b2b" /></View>
            <View style={styles.btnInfo}><Text style={styles.btnTitle}>Exporter Analyse Sucre</Text></View>
            {loadingDiabete ? <ActivityIndicator color="#ff4b2b" /> : <Ionicons name="cloud-download" size={24} color="#ff4b2b" />}
          </TouchableOpacity>

          <CircularChart value={chartData.calories[chartData.calories.length - 1] || 0} color="#43e97b" label="Apport Calories" unit="kcal" max={3000} />
          <TouchableOpacity style={[styles.wowBtn, styles.shadowGreen]} onPress={generateRepasPDF}>
            <View style={[styles.iconCircle, {backgroundColor: '#43e97b20'}]}><Ionicons name="nutrition" size={24} color="#43e97b" /></View>
            <View style={styles.btnInfo}><Text style={styles.btnTitle}>Télécharger Bilan Repas</Text></View>
            {loadingRepas ? <ActivityIndicator color="#43e97b" /> : <Ionicons name="cloud-download" size={24} color="#43e97b" />}
          </TouchableOpacity>

          {/* --- BOUTON RETOUR HYPER WOW --- */}
          <TouchableOpacity 
            style={styles.homeBtn} 
            onPress={() => router.push('/home')}
            activeOpacity={0.8}
          >
            <View style={styles.homeBtnGradient}>
                <Ionicons name="home" size={22} color="#FFF" style={{marginRight: 10}} />
                <Text style={styles.homeBtnText}>Retour au Tableau de Bord</Text>
                <Ionicons name="arrow-forward" size={18} color="rgba(255,255,255,0.5)" style={{marginLeft: 10}} />
            </View>
          </TouchableOpacity>

        </View>

        <View style={styles.footer}>
          <Ionicons name="lock-closed" size={14} color="#4facfe" />
          <Text style={styles.footerText}>SÉCURITÉ MILITAIRE AES-256</Text>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#020617' },
  scrollContent: { paddingBottom: 60 },
  
  headerCard: { 
    backgroundColor: '#0f172a', 
    padding: 25, 
    paddingTop: 50, 
    borderBottomLeftRadius: 40, 
    borderBottomRightRadius: 40,
    borderWidth: 1, borderColor: '#1e293b',
    shadowColor: '#4facfe', shadowOpacity: 0.2, shadowRadius: 30, elevation: 20
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brand: { fontSize: 10, fontWeight: '900', color: '#64748b', letterSpacing: 3 },
  mainTitle: { fontSize: 36, fontWeight: '900', color: '#FFF' },
  profileGlow: { shadowColor: '#FFF', shadowOpacity: 0.5, shadowRadius: 10 },
  welcomeText: { fontSize: 18, color: '#94a3b8', marginBottom: 25 },
  
  glassStats: { 
    flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.03)', 
    borderRadius: 25, padding: 15, justifyContent: 'space-around', alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)'
  },
  glassItem: { alignItems: 'center' },
  glassVal: { fontSize: 20, fontWeight: 'bold', color: '#FFF', marginVertical: 4 },
  glassLab: { fontSize: 9, color: '#64748b', textTransform: 'uppercase' },
  glassSeparator: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.05)' },

  listContainer: { padding: 20 },
  sectionTitle: { fontSize: 14, fontWeight: 'bold', color: '#64748b', letterSpacing: 2, marginBottom: 20 },

  chartContainer: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#0f172a', 
    borderRadius: 30, padding: 15, marginBottom: 12,
    borderWidth: 1, borderColor: '#1e293b', borderLeftWidth: 6
  },
  circularWrapper: { width: 85, height: 85, justifyContent: 'center', alignItems: 'center' },
  circleBase: { width: 75, height: 75, borderRadius: 37.5, borderWidth: 3, justifyContent: 'center', alignItems: 'center' },
  activeProgress: { position: 'absolute', width: 75, height: 75, borderRadius: 37.5, borderWidth: 3 },
  centerTextContainer: { alignItems: 'center' },
  valueText: { fontSize: 18, fontWeight: 'bold' },
  unitText: { fontSize: 8, color: '#64748b', fontWeight: 'bold' },
  
  infoWrapper: { marginLeft: 15, flex: 1 },
  labelHeader: { fontSize: 17, fontWeight: 'bold', color: '#FFF' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  subLabel: { fontSize: 11, color: '#64748b' },

  wowBtn: { 
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#1e293b', 
    padding: 16, borderRadius: 22, marginBottom: 35, borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)'
  },
  shadowBlue: { shadowColor: '#00c6ff', shadowOpacity: 0.3, shadowRadius: 15, elevation: 10 },
  shadowRed: { shadowColor: '#ff4b2b', shadowOpacity: 0.3, shadowRadius: 15, elevation: 10 },
  shadowGreen: { shadowColor: '#43e97b', shadowOpacity: 0.3, shadowRadius: 15, elevation: 10 },
  
  iconCircle: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  btnInfo: { flex: 1, marginLeft: 15 },
  btnTitle: { fontSize: 15, fontWeight: '700', color: '#cbd5e1' },

  // --- STYLE DU BOUTON HOME "HYPER WOW" ---
  homeBtn: {
    marginTop: 20,
    marginBottom: 10,
    borderRadius: 25,
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#4facfe',
    shadowColor: '#4facfe',
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 15,
    overflow: 'hidden'
  },
  homeBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 20,
  },
  homeBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
    textTransform: 'uppercase'
  },
  
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: 20 },
  footerText: { fontSize: 9, color: '#4facfe', marginLeft: 8, letterSpacing: 2, fontWeight: 'bold' }
});