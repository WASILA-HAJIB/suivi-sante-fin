import { useRouter } from "expo-router";
import {
  ImageBackground,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
} from "react-native";

export default function HomeScreen() {
  const router = useRouter(); // 👈 on utilise router.push pour naviguer

  return (
    <ImageBackground
      source={{
        uri: "https://images.unsplash.com/photo-1700832082200-af7deeb63d9b?q=80&w=1200&auto=format&fit=crop",
      }}
      style={styles.background}
    >
      <View style={styles.overlay} />

      <View style={styles.container}>
        {/* Badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>H&H HAJIB HEALTH</Text>
        </View>

        {/* Titre principal */}
        <Text style={styles.title}>
          Prenez le contrôle{"\n"}de votre santé
        </Text>

        {/* Description */}
        <Text style={styles.description}>
          Une plateforme intelligente pour suivre, comprendre
          et améliorer votre bien-être au quotidien.
        </Text>

        {/* Boutons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push("/login")} // 👈 navigation fiable
          >
            <Text style={styles.primaryText}>Se connecter</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => router.push("/signup")} // 👈 navigation fiable
          >
            <Text style={styles.secondaryText}>Créer un compte</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    resizeMode: "cover",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  container: {
    flex: 1,
    justifyContent: "flex-end",
    padding: 30,
  },
  badge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  badgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    letterSpacing: 1,
  },
  title: {
    fontSize: 38,
    fontWeight: "800",
    color: "#fff",
    lineHeight: 44,
    marginBottom: 15,
  },
  description: {
    fontSize: 18,
    color: "#eaeaea",
    marginBottom: 35,
    lineHeight: 26,
  },
  actions: {
    gap: 14,
  },
  primaryButton: {
    backgroundColor: "#fff",
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  primaryText: {
    color: "#000",
    fontSize: 17,
    fontWeight: "700",
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: "#fff",
    paddingVertical: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  secondaryText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});
