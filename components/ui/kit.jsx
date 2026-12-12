import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { palette } from "../../constants/theme";
import Icon from "./icon";

export function Brand({ subtitle }) {
  return (
    <View style={styles.brand}>
      <View style={styles.brandMark}>
        <Icon name="logo" size={27} color="#fff" />
      </View>
      <View>
        <Text style={styles.brandName}>
          Expresarte<Text style={{ color: palette.accent }}>.</Text>
        </Text>
        {subtitle ? <Text style={styles.brandSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

/** variant: "primary" | "secondary" | "danger" */
export function Button({
  label,
  icon,
  onPress,
  variant = "secondary",
  disabled = false,
  loading = false,
  style,
}) {
  const primary = variant === "primary";
  const blocked = disabled || loading;
  const color = blocked
    ? palette.disabledText
    : primary
    ? "#fff"
    : variant === "danger"
    ? palette.danger
    : palette.textButton;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && styles.buttonPrimary,
        pressed && {
          backgroundColor: primary ? palette.primaryPressed : palette.soft,
        },
        blocked && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color} />
      ) : icon ? (
        <Icon name={icon} size={20} color={color} />
      ) : null}
      <Text style={[styles.buttonText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  label,
  onPress,
  disabled = false,
  primary = false,
  size = 48,
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconButton,
        { width: size, height: size },
        primary && styles.buttonPrimary,
        pressed && {
          backgroundColor: primary ? palette.primaryPressed : palette.soft,
        },
        disabled && styles.buttonDisabled,
      ]}
    >
      <Icon
        name={icon}
        size={Math.round(size / 2)}
        color={
          disabled ? palette.disabledText : primary ? "#fff" : palette.textButton
        }
      />
    </Pressable>
  );
}

export function LinkText({ label, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={styles.linkTarget}
    >
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, hint, secure = false, style, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.muted}>{hint}</Text> : null}
      <View>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#766c86"
          secureTextEntry={secure && !visible}
          style={[styles.input, secure && { paddingRight: 52 }, style]}
          {...inputProps}
        />
        {secure ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              visible ? "Ocultar contraseña" : "Mostrar contraseña"
            }
            onPress={() => setVisible(!visible)}
            style={styles.eye}
          >
            <Icon
              name="eye"
              color={visible ? palette.primary : palette.textMuted}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function SearchField(props) {
  return (
    <View style={styles.search}>
      <Icon name="search" size={20} color={palette.textMuted} />
      <TextInput
        accessibilityLabel={props.placeholder}
        placeholderTextColor="#766c86"
        returnKeyType="search"
        style={styles.searchInput}
        {...props}
      />
    </View>
  );
}

export function Chip({ label, selected, onPress, tone, role = "button" }) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={
        role === "button" ? { selected } : { checked: selected }
      }
      onPress={onPress}
      style={[
        styles.chip,
        tone && { backgroundColor: tone.background, borderColor: tone.border },
        selected && (tone ? styles.chipToneSelected : styles.chipSelected),
      ]}
    >
      {selected ? (
        <Icon
          name="check"
          size={16}
          color={tone ? palette.softText : "#fff"}
        />
      ) : null}
      <Text
        style={[styles.chipText, selected && !tone && { color: "#fff" }]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Message({ children, tone = "error" }) {
  if (!children) return null;
  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.message, tone === "info" && styles.messageInfo]}
    >
      {children}
    </Text>
  );
}

export function Loading({ label = "Cargando…" }) {
  return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={palette.primary} />
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function EmptyState({ icon = "boards", title, text, children }) {
  return (
    <View style={styles.centered}>
      <View style={styles.emptyIcon}>
        <Icon name={icon} size={32} color={palette.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? (
        <Text style={[styles.muted, { textAlign: "center" }]}>{text}</Text>
      ) : null}
      {children}
    </View>
  );
}

export function Card({ title, children, style }) {
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <Text accessibilityRole="header" style={styles.cardTitle}>
          {title}
        </Text>
      ) : null}
      {children}
    </View>
  );
}

/**
 * Estructura común de pantalla: cabecera blanca y contenido.
 * `tab` indica que la pantalla vive dentro de las pestañas, que ya respetan el margen inferior.
 */
export function Screen({
  title,
  subtitle,
  onBack,
  action,
  scroll = false,
  tab = false,
  footer,
  children,
}) {
  const insets = useSafeAreaInsets();
  const bottom = tab ? 0 : insets.bottom;

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          {onBack ? (
            <IconButton icon="back" label="Volver" onPress={onBack} size={44} />
          ) : null}
          <View style={{ flex: 1 }}>
            <Text accessibilityRole="header" style={styles.headerTitle}>
              {title}
            </Text>
            {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
          </View>
          {action}
        </View>
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: 24 + (footer ? 0 : bottom) },
            ]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, paddingBottom: footer ? 0 : bottom }}>
            {children}
          </View>
        )}
        {footer ? (
          <View style={[styles.footer, { paddingBottom: bottom + 10 }]}>
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

export function Dialog({ title, visible, onClose, children }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      visible={visible}
      onRequestClose={onClose}
      supportedOrientations={["portrait", "landscape"]}
    >
      <View
        style={[
          styles.backdrop,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
      >
        <Pressable
          accessibilityLabel="Cerrar"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />
        <View accessibilityViewIsModal style={styles.dialog}>
          <View style={styles.dialogHeader}>
            <Text accessibilityRole="header" style={styles.dialogTitle}>
              {title}
            </Text>
            <IconButton icon="close" label="Cerrar" onPress={onClose} />
          </View>
          <ScrollView
            style={{ flexShrink: 1 }}
            contentContainerStyle={styles.dialogContent}
          >
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export const text = StyleSheet.create({
  muted: { fontSize: 14, lineHeight: 20, color: palette.textMuted },
  body: { fontSize: 16, lineHeight: 23, color: palette.text },
  strong: { fontSize: 16, fontWeight: "700", color: palette.text },
  label: { fontSize: 14, fontWeight: "700", color: palette.text },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background },
  header: {
    backgroundColor: palette.surface,
    borderBottomWidth: 1,
    borderBottomColor: palette.border,
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: palette.text,
  },
  scrollContent: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    padding: 16,
    gap: 16,
  },
  footer: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: palette.surface,
    borderTopWidth: 1,
    borderTopColor: palette.border,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 12 },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.primary,
  },
  brandName: {
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: palette.text,
  },
  brandSubtitle: { fontSize: 14, fontWeight: "500", color: palette.textMuted },
  button: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  buttonPrimary: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  buttonDisabled: {
    backgroundColor: palette.disabled,
    borderColor: palette.border,
  },
  buttonText: { fontSize: 14, fontWeight: "700", flexShrink: 1 },
  iconButton: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  linkTarget: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  link: {
    fontSize: 15,
    fontWeight: "700",
    color: palette.link,
    textDecorationLine: "underline",
  },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: "700", color: palette.text },
  input: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.fieldBorder,
    backgroundColor: palette.surface,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    color: palette.text,
  },
  eye: {
    position: "absolute",
    right: 0,
    top: 0,
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  search: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.fieldBorder,
    backgroundColor: palette.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: 46,
    paddingVertical: 8,
    fontSize: 16,
    color: palette.text,
  },
  chip: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  chipSelected: {
    backgroundColor: palette.primary,
    borderColor: palette.primary,
  },
  chipToneSelected: { borderColor: palette.primary, borderWidth: 2 },
  chipText: { fontSize: 14, fontWeight: "700", color: palette.textButton },
  message: {
    overflow: "hidden",
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    fontWeight: "600",
    color: palette.danger,
    backgroundColor: "#f9e1ee",
  },
  messageInfo: { color: palette.softText, backgroundColor: palette.soft },
  muted: { fontSize: 14, lineHeight: 20, color: palette.textMuted },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 24,
    backgroundColor: palette.background,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: palette.softBorder,
    backgroundColor: palette.soft,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    color: palette.text,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: palette.border,
    backgroundColor: palette.surface,
  },
  cardTitle: { fontSize: 17, fontWeight: "800", color: palette.text },
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    backgroundColor: palette.backdrop,
  },
  dialog: {
    width: "100%",
    maxWidth: 704,
    maxHeight: "100%",
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: palette.surface,
  },
  dialogHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 8,
  },
  dialogTitle: {
    flex: 1,
    fontSize: 23,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: palette.text,
  },
  dialogContent: { gap: 12, paddingHorizontal: 20, paddingBottom: 20 },
});
