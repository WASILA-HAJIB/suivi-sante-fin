import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  FlatList,
  TouchableOpacity,
  Alert,
  Animated,
  Dimensions,
  SafeAreaView,
  StatusBar
} from "react-native";
import { auth } from "../../config/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

export default function HomeScreen() {
  const [userName, setUserName] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerAnim = useState(new Animated.Value(-width))[0];
  const router = useRouter();

  useEffect(() => {
    if (auth.currentUser) {
      const email = auth.currentUser.email || "";
      setUserName(email.split("@")[0]);
    }
  }, []);

  const toggleDrawer = () => {
    Animated.timing(drawerAnim, {
      toValue: drawerOpen ? -width : 0,
      duration: 350,
      useNativeDriver: false,
    }).start();
    setDrawerOpen(!drawerOpen);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    }
  };

  const toggleDarkMode = () => setIsDarkMode(!isDarkMode);

  const recommendations = [
    {
      id: "1",
      title: "💧 Boire plus d'eau",
      description: "Restez hydraté tout au long de la journée.",
      image: "https://images.unsplash.com/photo-1662926912214-1a1bd0a07227?w=500&auto=format&fit=crop&q=60",
    },
    {
      id: "2",
      title: "🏃 Faire de l'exercice",
      description: "30 minutes de marche par jour pour garder la forme.",
      image: "https://images.unsplash.com/photo-1591291621164-2c6367723315?w=500&auto=format&fit=crop&q=60",
    },
    {
      id: "3",
      title: "🥗 Manger équilibré",
      description: "Incluez des fruits et légumes dans vos repas.",
      image: "https://images.unsplash.com/photo-1627045812159-6a448e9a3543?w=500&auto=format&fit=crop&q=60",
    },
    {
        id: "4",
        title: "🛌 Bien dormir",
        description: "Un sommeil réparateur de 7 à 8 heures par nuit.",
        image: "https://images.unsplash.com/photo-1585128719715-46776b56a0d1?w=500&auto=format&fit=crop&q=60",
      },
  ];

  type MenuPage = "/BioScanVFC" | "/suivi" | "/ia_analyse" | "/food_scanner" | "/chat"| "/HRVScanner"|"/HealthReport";

  const menuItems: { id: string; label: string; page: MenuPage; icon: any }[] = [
    { id: "1", label: "Tableau de bord", page: "/HealthReport", icon: "water-percent" },
    { id: "2", label: "Besoin d'eau", page: "/BioScanVFC", icon: "water-percent" },
    { id: "3", label: "Suivi Capteur", page: "/suivi", icon: "monitor-heart" },
    { id: "4", label: "Analyse Glycémie", page: "/ia_analyse", icon: "blood-bag" },
    { id: "5", label: "Prédire Kcal", page: "/food_scanner", icon: "food-apple" },
    { id: "6", label: "Chatbot AI", page: "/chat", icon: "robot-happy" },
    { id: "7", label: "Vous stressez ?", page: "/HRVScanner", icon: "monitor-heart" },
  ];

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
      
      {/* HEADER PRINCIPAL */}
      <SafeAreaView>
        <View style={[styles.header, isDarkMode && styles.darkHeader]}>
            <TouchableOpacity onPress={toggleDrawer} style={styles.iconButton}>
            <Feather name="menu" size={28} color="#FFD700" />
            </TouchableOpacity>

            <Text style={[styles.welcomeText, isDarkMode && styles.darkText]}>
                Binvenue sur votre espace
            </Text>

            <View style={styles.icons}>
            <TouchableOpacity onPress={toggleDarkMode} style={styles.iconButton}>
                <Feather name={isDarkMode ? "sun" : "moon"} size={24} color="#FFD700" />
            </TouchableOpacity>
            </View>
        </View>
      </SafeAreaView>

      {/* DRAWER MENU (LATERAL) */}
      <Animated.View style={[styles.drawer, { left: drawerAnim }, isDarkMode && styles.darkDrawer]}>
        <View style={styles.drawerHeader}>
            <Text style={[styles.drawerTitle, isDarkMode && styles.darkText]}>Services Elite</Text>
            <TouchableOpacity onPress={toggleDrawer}>
                <Feather name="x" size={30} color={isDarkMode ? "#fff" : "#000"} />
            </TouchableOpacity>
        </View>

        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={[styles.drawerItem, isDarkMode && styles.darkDrawerItem]}
            onPress={() => {
              toggleDrawer();
              router.push(item.page);
            }}
          >
            <View style={styles.iconCircle}>
                <MaterialCommunityIcons name={item.icon} size={24} color="#5856D6" />
            </View>
            <Text style={[styles.drawerText, isDarkMode && styles.darkText]}>
              {item.label}
            </Text>
            <Feather name="chevron-right" size={18} color="#CCC" style={{marginLeft: 'auto'}} />
          </TouchableOpacity>
        ))}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Feather name="log-out" size={20} color="#FF3B30" />
            <Text style={styles.logoutText}>Déconnexion</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* CONTENU PRINCIPAL */}
      <FlatList
        data={recommendations}
        ListHeaderComponent={() => (
            <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, isDarkMode && styles.darkText]}>
                    🌟 Vos Recommandations
                </Text>
                <Text style={styles.sectionSub}>Conseils santé personnalisés pour aujourd'hui</Text>
            </View>
        )}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.card, isDarkMode && styles.darkCard]}>
            <Image source={{ uri: item.image }} style={styles.cardImage} />
            <View style={styles.cardBody}>
                <Text style={[styles.cardTitle, isDarkMode && styles.darkText]}>{item.title}</Text>
                <Text style={[styles.cardDescription, isDarkMode && {color: '#AAA'}]}>{item.description}</Text>
            </View>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 40 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FB" },
  darkContainer: { backgroundColor: "#121212" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: "#fff",
    marginHorizontal: 15,
    marginTop: 10,
    borderRadius: 20,
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  darkHeader: { backgroundColor: "#1E1E1E" },
  welcomeText: { fontSize: 18, fontWeight: "bold", color: "#1C1C1E" },
  darkText: { color: "#fff" },
  icons: { flexDirection: "row" },
  iconButton: { padding: 5 },
  
  // Drawer Styles
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: width * 0.8,
    backgroundColor: "#fff",
    paddingTop: 60,
    paddingHorizontal: 20,
    zIndex: 1000,
    elevation: 20,
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  darkDrawer: { backgroundColor: "#121212" },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 40 },
  drawerTitle: { fontSize: 24, fontWeight: '800' },
  drawerItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: '#F2F2F7', 
    padding: 15, 
    borderRadius: 18, 
    marginBottom: 15 
  },
  darkDrawerItem: { backgroundColor: '#1E1E1E' },
  iconCircle: { width: 40, height: 40, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  drawerText: { fontSize: 16, fontWeight: "600", color: '#1C1C1E' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 'auto', marginBottom: 50, padding: 15 },
  logoutText: { color: '#FF3B30', fontWeight: 'bold', marginLeft: 10, fontSize: 16 },

  // List Styles
  sectionHeader: { marginHorizontal: 20, marginTop: 25, marginBottom: 15 },
  sectionTitle: { fontSize: 22, fontWeight: "800", color: "#1C1C1E" },
  sectionSub: { fontSize: 14, color: "#8E8E93", marginTop: 4 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 25,
    marginHorizontal: 20,
    marginBottom: 20,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  darkCard: { backgroundColor: "#1E1E1E" },
  cardImage: { width: "100%", height: 200 },
  cardBody: { padding: 20 },
  cardTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 8 },
  cardDescription: { fontSize: 14, color: "#636366", lineHeight: 20 },
});