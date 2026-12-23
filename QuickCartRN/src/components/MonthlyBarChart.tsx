import { ScrollView, StyleSheet, Text, View } from "react-native";

export type BarChartItem = {
  label: string;
  value: number;
};

type MonthlyBarChartProps = {
  title: string;
  subtitle: string;
  data: BarChartItem[];
  barColor: string;
  formatValue?: (value: number) => string;
};

const MAX_BAR_HEIGHT = 150;

export default function MonthlyBarChart({
  title,
  subtitle,
  data,
  barColor,
  formatValue = (value) => String(value),
}: MonthlyBarChartProps) {
  const maxValue = data.reduce((max, item) => Math.max(max, item.value), 0);

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>

      {data.length === 0 ? (
        <Text style={styles.empty}>No monthly data available yet.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.chartArea}>
            {data.map((item) => {
              const ratio = maxValue > 0 ? item.value / maxValue : 0;
              const barHeight = Math.max(
                item.value > 0 ? 12 : 4,
                Math.round(ratio * MAX_BAR_HEIGHT),
              );

              return (
                <View key={item.label} style={styles.barColumn}>
                  <Text style={styles.valueLabel} numberOfLines={1}>
                    {formatValue(item.value)}
                  </Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        { height: barHeight, backgroundColor: barColor },
                      ]}
                    />
                  </View>
                  <Text style={styles.monthLabel}>{item.label}</Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  title: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#222222",
  },
  subtitle: {
    fontSize: 13,
    color: "#666666",
    marginTop: 4,
    marginBottom: 14,
  },
  empty: {
    fontSize: 14,
    color: "#777777",
    paddingVertical: 16,
  },
  chartArea: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingTop: 8,
    paddingBottom: 4,
    minWidth: "100%",
  },
  barColumn: {
    alignItems: "center",
    marginRight: 16,
    minWidth: 56,
  },
  valueLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#333333",
    marginBottom: 6,
  },
  barTrack: {
    height: MAX_BAR_HEIGHT,
    justifyContent: "flex-end",
    alignItems: "center",
    width: 34,
    backgroundColor: "#f1f5f9",
    borderRadius: 6,
    overflow: "hidden",
  },
  bar: {
    width: "100%",
    borderRadius: 6,
  },
  monthLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#555555",
    marginTop: 8,
  },
});
