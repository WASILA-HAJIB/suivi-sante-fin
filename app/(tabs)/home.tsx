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
} from "react-native";
import { auth } from "../../config/firebase";
import { signOut } from "firebase/auth";
import { useRouter } from "expo-router";
import { Feather } from "@expo/vector-icons";

const { width } = Dimensions.get("window");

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
    setDrawerOpen(!drawerOpen);
    Animated.timing(drawerAnim, {
      toValue: drawerOpen ? -width : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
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
      image:
        "https://images.unsplash.com/photo-1662926912214-1a1bd0a07227?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MjJ8fEJvaXJlJTIwcGx1cyUyMGQnZWF1fGVufDB8fDB8fHww",
    },
    {
      id: "2",
      title: "🏃 Faire de l'exercice",
      description: "30 minutes de marche par jour pour garder la forme.",
      image:
        "https://images.unsplash.com/photo-1591291621164-2c6367723315?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzF8fEZhaXJlJTIwZGUlMjBsJ2V4ZXJjaWNlfGVufDB8fDB8fHww",
    },
    {
      id: "3",
      title: "🥗 Manger équilibré",
      description: "Incluez des fruits et légumes dans vos repas.",
      image:
        "https://images.unsplash.com/photo-1627045812159-6a448e9a3543?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8OHx8TWFuZ2VyJTIwJUMzJUE5cXVpbGliciVDMyVBOXxlbnwwfHwwfHx8MA%3D%3D",
    },

    {
    id: "4",
    title: "🛌 Bien dormir",
    description: "Un sommeil réparateur de 7 à 8 heures par nuit.",
    image:
      "https://images.unsplash.com/photo-1585128719715-46776b56a0d1?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MzR8fEJpZW4lMjBkb3JtaXJ8ZW58MHx8MHx8fDA%3D",
  },
  {
    id: "5",
    title: "🧘 Gérer le stress",
    description: "Pratiquez la méditation ou la respiration profonde.",
    image:
      "https://images.unsplash.com/photo-1506126613408-eca07ce68773?q=80&w=400&auto=format&fit=crop",
  },
  {
    id: "6",
    title: "🌞 Profiter du soleil",
    description: "Exposez-vous à la lumière naturelle pour la vitamine D.",
    image:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=400&auto=format&fit=crop",
  },
  ];

  type MenuPage = "/profil" | "/suivi";

  const menuItems: { id: string; label: string; page: MenuPage }[] = [
    { id: "1", label: "Profil", page: "/profil" },
    { id: "2", label: "Suivi", page: "/suivi" },
  ];

  return (
    <View style={[styles.container, isDarkMode && styles.darkContainer]}>
      {/* Header */}
      <View style={[styles.header, isDarkMode && styles.darkHeader]}>
        <TouchableOpacity onPress={toggleDrawer} style={styles.iconButton}>
          <Feather
            name="menu"
            size={28}
            color={isDarkMode ? "#FFD700" : "#FFD700"}
          />
        </TouchableOpacity>

        <Text style={[styles.welcomeText, isDarkMode && styles.darkText]}>
          Bienvenue, {userName} !
        </Text>

        <View style={styles.icons}>
          <TouchableOpacity onPress={toggleDarkMode} style={styles.iconButton}>
            <Feather
              name={isDarkMode ? "sun" : "moon"}
              size={24}
              color={isDarkMode ? "#FFD700" : "#FFD700"}
            />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleLogout} style={styles.iconButton}>
            <Feather
              name="log-out"
              size={24}
              color={isDarkMode ? "#fff" : "#000"}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Drawer */}
      <Animated.View
        style={[
          styles.drawer,
          { left: drawerAnim },
          isDarkMode && styles.darkDrawer,
        ]}
      >
        {/* Croix pour fermer */}
        <TouchableOpacity onPress={toggleDrawer} style={styles.closeButton}>
          <Feather name="x" size={28} color={isDarkMode ? "#fff" : "#000"} />
        </TouchableOpacity>

        {menuItems.map((item) => (
          <TouchableOpacity
            key={item.id}
            style={styles.drawerItem}
            onPress={() => {
              toggleDrawer();
              router.push(item.page);
            }}
          >
            <Text style={[styles.drawerText, isDarkMode && styles.darkText]}>
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </Animated.View>

      {/* Recommandations */}
      <Text style={[styles.sectionTitle, isDarkMode && styles.darkText]}>
        🌟 Recommandations de votre santé
      </Text>

      <FlatList
        data={recommendations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.card, isDarkMode && styles.darkCard]}>
            <Image source={{ uri: item.image }} style={styles.cardImage} />
            <Text style={[styles.cardTitle, isDarkMode && styles.darkText]}>
              {item.title}
            </Text>
            <Text style={[styles.cardDescription, isDarkMode && styles.darkText]}>
              {item.description}
            </Text>
          </View>
        )}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f0f8ff", padding: 20 },
  darkContainer: { backgroundColor: "#121212" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 15,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.9)",
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  darkHeader: { backgroundColor: "rgba(30,30,30,0.9)" },
  welcomeText: { fontSize: 20, fontWeight: "700", color: "#000" },
  darkText: { color: "#fff" },
  icons: { flexDirection: "row" },
  iconButton: { marginLeft: 15 },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: width * 0.7,
    backgroundColor: "#fff",
    paddingTop: 70,
    paddingHorizontal: 20,
    zIndex: 10,
  },
  darkDrawer: { backgroundColor: "#1e1e1e" },
  closeButton: { alignSelf: "flex-end", marginBottom: 20 },
  drawerItem: { paddingVertical: 15 },
  drawerText: { fontSize: 18, fontWeight: "600" },
  sectionTitle: {
    fontSize: 24,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 20,
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 4,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  darkCard: { backgroundColor: "#1e1e1e" },
  cardImage: { width: "100%", height: 160, borderRadius: 12, marginBottom: 10 },
  cardTitle: { fontSize: 20, fontWeight: "700", marginBottom: 5 },
  cardDescription: { fontSize: 15, color: "#555" },
});
