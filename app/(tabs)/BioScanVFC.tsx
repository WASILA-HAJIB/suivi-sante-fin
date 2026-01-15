import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, Dimensions, ScrollView, FlatList, Alert, Animated } from 'react-native';
import * as Location from 'expo-location';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

const { width } = Dimensions.get('window');

export default function BioFluxElite() {
  const router = useRouter();

  // États principaux
  const [weatherData, setWeatherData] = useState<any>(null);
  const [fullHourlyData, setFullHourlyData] = useState<any[]>([]); 
  const [selectedDayIndex, setSelectedDayIndex] = useState(0); 
  const [city, setCity] = useState("Analyse...");
  const [consumed, setConsumed] = useState(0);
  const [loading, setLoading] = useState(true);

  // Valeur animée pour le niveau de l'eau
  const animatedWaterLevel = useRef(new Animated.Value(0)).current;

  const daysLabels = ["Auj.", "Dem.", "J+2", "J+3", "J+4", "J+5", "J+6"];

  useEffect(() => { initApp(); }, []);

  // Déclenche l'animation quand la consommation ou l'objectif change
  useEffect(() => {
    const stats = getDailyStats();
    const targetProgress = Math.min((consumed / stats.goal) * 100, 100);
    
    Animated.timing(animatedWaterLevel, {
      toValue: targetProgress,
      duration: 1000, // 1 seconde pour monter
      useNativeDriver: false,
    }).start();
  }, [consumed, weatherData]);

  const initApp = async () => {
    await loadSavedProgress();
    await loadData();
  };

  const saveProgress = async (val: number) => {
    try { await AsyncStorage.setItem('@water_consumed', val.toString()); } catch (e) {}
  };

  const loadSavedProgress = async () => {
    try {
      const saved = await AsyncStorage.getItem('@water_consumed');
      if (saved !== null) setConsumed(parseFloat(saved));
    } catch (e) {}
  };

  const loadData = async () => {
    try {
      setLoading(true);
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') { Alert.alert("GPS requis"); setLoading(false); return; }

      let location = await Location.getCurrentPositionAsync({});
      const { latitude: lat, longitude: lon } = location.coords;

      let reverseGeocode = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
      setCity(reverseGeocode[0]?.city || "Ma Position");

      const response = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&hourly=temperature_2m,relative_humidity_2m,weathercode,windspeed_10m&daily=uv_index_max,temperature_2m_max&timezone=auto`
      );
      const data = await response.json();
      setWeatherData(data);

      const hourlyMapped = data.hourly.time.map((time: string, index: number) => ({
        time: time.split('T')[1].substring(0, 5),
        temp: data.hourly.temperature_2m[index],
        code: data.hourly.weathercode[index],
        wind: data.hourly.windspeed_10m[index]
      }));
      setFullHourlyData(hourlyMapped);
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const getDailyStats = (index = selectedDayIndex) => {
    if (!weatherData) return { temp: 0, uv: 0, humidity: 0, goal: 2.1 };
    const tempMax = weatherData.daily.temperature_2m_max[index];
    const uvIdx = weatherData.daily.uv_index_max[index];
    const dayStart = index * 24;
    const dayHumidities = weatherData.hourly.relative_humidity_2m.slice(dayStart, dayStart + 24);
    const avgHumidity = dayHumidities.reduce((a:number, b:number) => a + b, 0) / 24;

    let goal = 2.1;
    if (tempMax > 25) goal += (tempMax - 25) * 0.15;
    if (avgHumidity < 40) goal += 0.3;

    return {
      temp: Math.round(tempMax),
      uv: uvIdx,
      humidity: Math.round(avgHumidity),
      goal: parseFloat(goal.toFixed(1))
    };
  };

  const getPrediction = () => {
    if (!weatherData || selectedDayIndex > 0) return null;
    const tomorrow = getDailyStats(1);
    if (tomorrow.temp > 28 || tomorrow.uv > 6) {
      return {
        title: "PRÉDICTION SANTÉ 🔮",
        msg: `Demain, risque de déshydratation élevé (${tomorrow.temp}°C + UV ${tomorrow.uv})`,
        reco: tomorrow.goal
      };
    }
    return {
      title: "STABILITÉ 🔮",
      msg: "Climat stable pour les prochaines 48h. Maintenez votre rythme.",
      reco: tomorrow.goal
    };
  };

  const stats = getDailyStats();
  const prediction = getPrediction();
  const displayedHours = fullHourlyData.slice(selectedDayIndex * 24, (selectedDayIndex + 1) * 24);
  const themeColor = stats.temp > 28 ? '#FFF1EB' : '#E3F2FD';

  // Interpolation de la hauteur animée
  const waterHeight = animatedWaterLevel.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#007AFF" /></View>;

  return (
    <ScrollView style={[styles.container, { backgroundColor: themeColor }]} showsVerticalScrollIndicator={false}>
      
      <View style={styles.topNav}>
        <TouchableOpacity style={styles.homeBtn} onPress={() => router.push('/home')}>
            <Text style={styles.homeBtnText}>🏠 Retour</Text>
        </TouchableOpacity>

        {selectedDayIndex !== 0 && (
          <TouchableOpacity style={styles.todayChip} onPress={() => setSelectedDayIndex(0)}>
            <Text style={styles.todayChipText}>AUJOURD'HUI</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.logoText}>BIO<Text style={{color: '#007AFF'}}>FLUX</Text></Text>

      {/* SÉLECTEUR DE JOURS */}
      <View style={styles.daySelector}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {daysLabels.map((label, index) => (
            <TouchableOpacity 
              key={index} 
              onPress={() => setSelectedDayIndex(index)}
              style={[styles.dayTab, selectedDayIndex === index && styles.dayTabActive]}
            >
              <Text style={[styles.dayTabText, selectedDayIndex === index && styles.dayTabTextActive]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* PRÉDICTION */}
      {selectedDayIndex === 0 && prediction && (
        <View style={styles.predictionCard}>
          <Text style={styles.predictTitle}>{prediction.title}</Text>
          <Text style={styles.predictMsg}>{prediction.msg}</Text>
          <Text style={styles.predictGoal}>Objectif : <Text style={{fontWeight:'900'}}>{prediction.reco}L</Text></Text>
        </View>
      )}

      {/* CARD PRINCIPALE */}
      <View style={styles.mainCard}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.cityText}>{city}</Text>
            <Text style={styles.dateText}>{daysLabels[selectedDayIndex] === "Auj." ? "Aujourd'hui" : `Focus ${daysLabels[selectedDayIndex]}`}</Text>
          </View>
          <Text style={styles.tempMain}>{stats.temp}°C</Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="water-percent" size={26} color="#007AFF" />
            <Text style={styles.statVal}>{stats.humidity}%</Text>
            <Text style={styles.statDesc}>Humidité</Text>
          </View>
          <View style={[styles.statBox, { borderLeftWidth: 1, borderRightWidth: 1, borderColor: '#F2F2F7' }]}>
            <MaterialCommunityIcons name="sun-wireless" size={26} color="#FF9500" />
            <Text style={styles.statVal}>{stats.uv}</Text>
            <Text style={styles.statDesc}>Index UV</Text>
          </View>
          <View style={styles.statBox}>
            <MaterialCommunityIcons name="lightning-bolt" size={26} color="#5856D6" />
            <Text style={styles.statVal}>{stats.temp < 25 ? 'TOP' : 'BAS'}</Text>
            <Text style={styles.statDesc}>Énergie</Text>
          </View>
        </View>
      </View>

      {/* HYDRATATION AVEC CERCLE ANIMÉ */}
      <View style={styles.hydrationCard}>
        <View style={styles.hydroHeader}>
          <Text style={styles.hydroLabel}>BESOIN CELLULAIRE</Text>
          {selectedDayIndex === 0 && (
             <TouchableOpacity onPress={() => {setConsumed(0); saveProgress(0);}}>
               <MaterialCommunityIcons name="refresh" size={18} color="#AAA" />
             </TouchableOpacity>
          )}
        </View>
        <Text style={styles.hydroGoal}>{stats.goal}L</Text>
        
        <View style={styles.progressRow}>
          <View style={styles.waterCircle}>
            {/* VUE ANIMÉE POUR LE NIVEAU D'EAU */}
            <Animated.View style={[styles.waterLevel, { height: waterHeight }]} />
            <MaterialCommunityIcons name="waves" size={30} color="#007AFF" style={{position:'absolute', top: 35}} />
          </View>
          <View style={{marginLeft: 20}}>
            <Text style={styles.percentText}>{Math.round((consumed / stats.goal) * 100)}%</Text>
            <Text style={styles.subPercent}>{consumed.toFixed(2)}L / {stats.goal}L</Text>
          </View>
        </View>

        {selectedDayIndex === 0 && (
          <TouchableOpacity style={styles.addBtn} onPress={() => {
            const next = parseFloat((consumed + 0.25).toFixed(2));
            setConsumed(next);
            saveProgress(next);
          }}>
            <Text style={styles.addBtnText}>+ BOIRE 250ML</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={{height: 60}} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, paddingTop: 40 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topNav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  homeBtn: { backgroundColor: '#FFF', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, elevation: 3 },
  homeBtnText: { fontSize: 13, fontWeight: '800', color: '#1C1C1E' },
  todayChip: { backgroundColor: '#1C1C1E', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  todayChipText: { color: '#FFF', fontSize: 10, fontWeight: '800' },
  logoText: { fontSize: 28, fontWeight: '900', color: '#1C1C1E', textAlign: 'center', marginVertical: 15 },
  daySelector: { marginBottom: 20 },
  dayTab: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.7)', marginRight: 10 },
  dayTabActive: { backgroundColor: '#007AFF' },
  dayTabText: { color: '#8E8E93', fontWeight: '700', fontSize: 13 },
  dayTabTextActive: { color: '#FFF' },
  predictionCard: { backgroundColor: '#EBE9FF', borderRadius: 25, padding: 20, marginBottom: 20, borderLeftWidth: 6, borderColor: '#5856D6', elevation: 4 },
  predictTitle: { fontSize: 12, fontWeight: '900', color: '#5856D6', marginBottom: 4 },
  predictMsg: { fontSize: 14, color: '#333', fontWeight: '600', lineHeight: 20 },
  predictGoal: { fontSize: 12, color: '#5856D6', marginTop: 8 },
  mainCard: { backgroundColor: '#FFF', borderRadius: 30, padding: 25, elevation: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  cityText: { fontSize: 14, fontWeight: '700', color: '#8E8E93' },
  dateText: { fontSize: 18, fontWeight: '900', color: '#1C1C1E' },
  tempMain: { fontSize: 48, fontWeight: '900', color: '#1C1C1E' },
  statsGrid: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#F2F2F7', paddingTop: 20 },
  statBox: { flex: 1, alignItems: 'center' },
  statVal: { fontSize: 17, fontWeight: '900', color: '#1C1C1E', marginTop: 5 },
  statDesc: { fontSize: 10, color: '#AAA', fontWeight: '700' },
  hydrationCard: { backgroundColor: '#FFF', borderRadius: 30, padding: 25, marginTop: 25, elevation: 12 },
  hydroHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hydroLabel: { color: '#007AFF', fontSize: 11, fontWeight: '900' },
  hydroGoal: { fontSize: 42, fontWeight: '900', color: '#1C1C1E' },
  progressRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 20 },
  waterCircle: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#F0F9FF', overflow: 'hidden', justifyContent: 'flex-end', alignItems: 'center', borderWidth: 2, borderColor: '#E3F2FD' },
  waterLevel: { width: '100%', backgroundColor: '#007AFF', opacity: 0.75 },
  percentText: { fontSize: 36, fontWeight: '900', color: '#007AFF' },
  subPercent: { fontSize: 12, color: '#AAA', fontWeight: '700' },
  addBtn: { backgroundColor: '#007AFF', paddingVertical: 18, borderRadius: 22, alignItems: 'center' },
  addBtnText: { color: '#FFF', fontWeight: '900', fontSize: 16 }
});
