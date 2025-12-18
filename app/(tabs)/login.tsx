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
import { signInWithEmailAndPassword, sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../../config/firebase";
import { useRouter } from "expo-router";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleLogin = async () => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      Alert.alert("✅ Connexion réussie !");
      router.push("/home");
    } catch (error: any) {
      Alert.alert("❌ Erreur", error.message);
    }
  };

  const handleResetPassword = async () => {
    const fixedEmail = "wassila.hajib2004@gmail.com";
    try {
      await sendPasswordResetEmail(auth, fixedEmail);
      Alert.alert(
        "✅ Email envoyé",
        `Un email de réinitialisation a été envoyé à ${fixedEmail}. Vérifiez votre boîte de réception.`
      );
    } catch (error: any) {
      Alert.alert("❌ Erreur", error.message);
    }
  };

  return (
    <ImageBackground
      source={{
        uri: "https://plus.unsplash.com/premium_photo-1722728217865-9713e88ce953?q=80&w=774&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
      }}
      style={styles.background}
    >
      <View style={styles.overlay} />

      <View style={styles.container}>
        {/* Badge */}
        <View style={styles.badge}>
          <Text style={styles.badgeText}>H&H HEALTH</Text>
        </View>

        {/* Titre */}
        <Text style={styles.title}>Bienvenue de nouveau !</Text>
        <Text style={styles.subtitle}>Connectez-vous pour suivre votre santé 🌿</Text>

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

        {/* Bouton se connecter */}
        <TouchableOpacity style={styles.primaryButton} onPress={handleLogin}>
          <Text style={styles.primaryText}>🔐 Se connecter</Text>
        </TouchableOpacity>

        {/* Mot de passe oublié */}
        <TouchableOpacity style={styles.secondaryButton} onPress={handleResetPassword}>
          <Text style={styles.secondaryText}>Mot de passe oublié ?</Text>
        </TouchableOpacity>

        {/* Créer un compte */}
        <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push("/signup")}>
          <Text style={styles.secondaryText}>📝 Créer un compte</Text>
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
  badgeText: { color: "#fff", fontSize: 12, fontWeight: "600", letterSpacing: 1 },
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
    backgroundColor: "#d7abc5ff", // couleur bleue turquiose
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  primaryText: { color: "#100e0eff", fontSize: 18, fontWeight: "700" },
  secondaryButton: {
    width: "100%",
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#aa7a9fff",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    marginBottom: 12,
  },
  secondaryText: { color: "#fff9feff", fontSize: 16, fontWeight: "600" },
});
