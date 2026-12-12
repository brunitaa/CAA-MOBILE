import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ArasaacCredit from "../components/arasaacCredit";
import Icon from "../components/ui/icon";
import { Brand, Button, Dialog, text } from "../components/ui/kit";
import { palette } from "../constants/theme";

const helpSteps = [
  "Entra como Usuario y elige tu nombre para abrir el tablero.",
  "Toca un pictograma o una sugerencia para añadirlo a tu frase.",
  "Usa el altavoz para escuchar la frase, la flecha para quitar el último pictograma o la papelera para empezar de nuevo.",
  "Entra como Familia o cuidador para crear tableros, pictogramas y personas.",
];

function AccessCard({ label, description, icon, primary, onPress, style }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. ${description}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        primary && styles.cardPrimary,
        pressed && { backgroundColor: "#e8dff5" },
        style,
      ]}
    >
      <View style={[styles.cardIcon, primary && styles.cardIconPrimary]}>
        <Icon
          name={icon}
          size={28}
          color={primary ? "#fff" : palette.primary}
        />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{label}</Text>
        <Text style={styles.cardText}>{description}</Text>
      </View>
      <Icon name="arrow" color={palette.primary} />
    </Pressable>
  );
}

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [helpVisible, setHelpVisible] = useState(false);
  const wide = width >= 640;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Brand subtitle="Comunicador CAA" />
        <Button
          label="Ayuda"
          icon="help"
          onPress={() => setHelpVisible(true)}
        />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
      >
        <View style={styles.intro}>
          <View style={styles.introIcon}>
            <Icon name="logo" size={36} color={palette.primary} />
          </View>
          <Text accessibilityRole="header" style={styles.title}>
            Bienvenido a Expresarte
            <Text style={{ color: palette.accent }}>.</Text>
          </Text>
          <Text style={styles.subtitle}>
            Construye y comparte frases con pictogramas. Elige cómo quieres
            entrar.
          </Text>
        </View>

        <View style={[styles.cards, wide && { flexDirection: "row" }]}>
          <AccessCard
            primary
            label="Usuario"
            description="Abre el tablero para comunicarte con pictogramas."
            icon="user"
            onPress={() => router.push("/account-selection")}
            style={wide && { flex: 1 }}
          />
          <AccessCard
            label="Familia o cuidador"
            description="Prepara tableros y pictogramas para acompañar la comunicación."
            icon="family"
            onPress={() => router.push("/login")}
            style={wide && { flex: 1 }}
          />
        </View>

        <View style={styles.register}>
          <Text style={text.muted}>¿Aún no tienes cuenta?</Text>
          <Button
            label="Registrarme"
            icon="plus"
            onPress={() => router.push("/register-caregiver")}
          />
        </View>
      </ScrollView>

      <Dialog
        title="Ayuda"
        visible={helpVisible}
        onClose={() => setHelpVisible(false)}
      >
        {helpSteps.map((step, index) => (
          <View key={step} style={styles.step}>
            <Text style={styles.stepNumber}>{index + 1}</Text>
            <Text style={[text.body, { flex: 1 }]}>{step}</Text>
          </View>
        ))}
        <ArasaacCredit />
      </Dialog>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignSelf: "center",
    width: "100%",
    maxWidth: 1000,
    gap: 28,
    paddingHorizontal: 16,
    paddingTop: 32,
  },
  intro: { alignItems: "center" },
  introIcon: {
    width: 68,
    height: 68,
    marginBottom: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: palette.softBorder,
    backgroundColor: palette.soft,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 35,
    lineHeight: 42,
    fontWeight: "800",
    letterSpacing: -0.9,
    textAlign: "center",
    color: palette.text,
  },
  subtitle: {
    maxWidth: 480,
    marginTop: 12,
    fontSize: 16,
    lineHeight: 24,
    textAlign: "center",
    color: palette.textMuted,
  },
  cards: { gap: 16 },
  card: {
    minHeight: 136,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  cardPrimary: {
    borderColor: palette.softBorder,
    backgroundColor: palette.soft,
  },
  cardIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.soft,
  },
  cardIconPrimary: { backgroundColor: palette.primary },
  cardTitle: {
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: palette.text,
  },
  cardText: {
    marginTop: 4,
    fontSize: 15,
    lineHeight: 22,
    color: palette.textMuted,
  },
  register: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  step: { flexDirection: "row", gap: 12 },
  stepNumber: {
    width: 28,
    height: 28,
    overflow: "hidden",
    borderRadius: 14,
    lineHeight: 28,
    textAlign: "center",
    fontWeight: "800",
    color: palette.softText,
    backgroundColor: palette.soft,
  },
});
