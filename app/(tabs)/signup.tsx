import { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ImageBackground,
} from "react-native";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { auth } from "../../config/firebase";
import { useRouter } from "expo-router";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleSignup = async () => {
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      Alert.alert("✅ Compte créé avec succès !");
      router.push("/home"); // Redirection vers Home après inscription
    } catch (error: any) {
      Alert.alert("❌ Erreur", error.message);
    }
  };

  return (
    <ImageBackground
      source={{
        uri: "https://plus.unsplash.com/premium_photo-1670165805306-0c192f696037?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1yZWxhdGVkfDgxfHx8ZW58MHx8fHx8",
      }}
      style={styles.background}
    >
      <View style={styles.overlay} />

      <View style={styles.container}>
        {/* Badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>H&H Hajib Health</Text>
        </View>

        {/* Titre */}
        <Text style={styles.title}>Créer un compte</Text>
        <Text style={styles.subtitle}>
          Rejoignez-nous pour suivre votre santé 🌿
        </Text>

        {/* Inputs */}
        <TextInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          style={styles.input}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextInput
          placeholder="Mot de passe"
          value={password}
          onChangeText={setPassword}
          style={styles.input}
          secureTextEntry
        />

        {/* Bouton s'inscrire */}
        <TouchableOpacity style={styles.primaryButton} onPress={handleSignup}>
          <Text style={styles.primaryText}>📝 S'inscrire</Text>
        </TouchableOpacity>

        {/* Bouton déjà inscrit */}
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push("/login")}
        >
          <Text style={styles.secondaryText}>
            🔄 Déjà inscrit ? Connectez-vous
          </Text>
        </TouchableOpacity>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, resizeMode: "cover" },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.5)" },
  container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 30 },
  badge: {
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 25,
  },
  badgeText: { color: "#fff", fontSize: 20, fontWeight: "600", letterSpacing: 1 },
  title: { fontSize: 36, fontWeight: "800", color: "#fff", marginBottom: 10, textAlign: "center" },
  subtitle: { fontSize: 18, color: "#e0f7f7", marginBottom: 25, textAlign: "center" },
  input: {
    width: "100%",
    backgroundColor: "#fff",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  primaryButton: {
    width: "100%",
    backgroundColor: "#b86731ff", // couleur liée à l'arrière-plan
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  primaryText: { color: "#000", fontSize: 18, fontWeight: "700" },
  secondaryButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#d27926ff",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  secondaryText: { color: "#e26f17ff", fontSize: 16, fontWeight: "600" },
});
