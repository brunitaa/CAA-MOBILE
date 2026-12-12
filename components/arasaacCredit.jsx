import { Linking, Text, View } from "react-native";
import { LinkText, text } from "./ui/kit";

/** Cita que exige la licencia de los pictogramas. */
export default function ArasaacCredit() {
  return (
    <View>
      <Text style={text.muted}>
        Los símbolos pictográficos utilizados son propiedad del Gobierno de
        Aragón y han sido creados por Sergio Palao para ARASAAC, que los
        distribuye bajo Licencia Creative Commons BY-NC-SA.
      </Text>
      <LinkText
        label="Visitar arasaac.org"
        onPress={() => Linking.openURL("https://arasaac.org")}
      />
    </View>
  );
}
