import React, { useEffect, useRef, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import {
  formatDisplayDate,
  parseDisplayDate,
} from "../utils/availability";

const ROW_HEIGHT = 42;
const pad = (value) => String(value).padStart(2, "0");

const startOfMonth = (date) =>
  new Date(date.getFullYear(), date.getMonth(), 1);

export function CalendarDatePicker({ label, value, onChange }) {
  const [visible, setVisible] = useState(false);
  const [month, setMonth] = useState(() =>
    startOfMonth(parseDisplayDate(value) || new Date()),
  );
  const selectedDate = parseDisplayDate(value);
  const monthLabel = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(month);
  const leadingDays = (month.getDay() + 6) % 7;
  const daysInMonth = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  const calendarDays = Array.from(
    { length: leadingDays + daysInMonth },
    (_, index) => index - leadingDays + 1,
  );

  const openCalendar = () => {
    setMonth(startOfMonth(selectedDate || new Date()));
    setVisible(true);
  };

  const selectDate = (day) => {
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    onChange(formatDisplayDate(date));
    setVisible(false);
  };

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={openCalendar}
          style={styles.fieldButton}
        >
          <Icon name="calendar-month-outline" size={20} color="#4f8f80" />
          <Text style={[styles.fieldValue, !value && styles.placeholder]}>
            {value || "Select date (DD/MM/YYYY)"}
          </Text>
          <Icon name="chevron-down" size={20} color="#6b756f" />
        </TouchableOpacity>
      </View>
      <Modal
        animationType="fade"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>{label}</Text>
            <View style={styles.monthHeader}>
              <TouchableOpacity
                accessibilityLabel="Previous month"
                onPress={() =>
                  setMonth(
                    (current) =>
                      new Date(
                        current.getFullYear(),
                        current.getMonth() - 1,
                        1,
                      ),
                  )
                }
                style={styles.monthButton}
              >
                <Icon name="chevron-left" size={24} color="#2f3a33" />
              </TouchableOpacity>
              <Text style={styles.monthLabel}>{monthLabel}</Text>
              <TouchableOpacity
                accessibilityLabel="Next month"
                onPress={() =>
                  setMonth(
                    (current) =>
                      new Date(
                        current.getFullYear(),
                        current.getMonth() + 1,
                        1,
                      ),
                  )
                }
                style={styles.monthButton}
              >
                <Icon name="chevron-right" size={24} color="#2f3a33" />
              </TouchableOpacity>
            </View>
            <View style={styles.calendarGrid}>
              {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
                <View key={day} style={styles.calendarCell}>
                  <Text style={styles.weekdayLabel}>{day}</Text>
                </View>
              ))}
              {calendarDays.map((day, index) => {
                if (day < 1) {
                  return <View key={`blank-${index}`} style={styles.calendarCell} />;
                }
                const isSelected =
                  selectedDate?.getFullYear() === month.getFullYear() &&
                  selectedDate?.getMonth() === month.getMonth() &&
                  selectedDate?.getDate() === day;
                return (
                  <TouchableOpacity
                    accessibilityRole="button"
                    key={day}
                    onPress={() => selectDate(day)}
                    style={[
                      styles.calendarCell,
                      styles.dayButton,
                      isSelected && styles.selectedDay,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isSelected && styles.selectedDayText,
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <View style={styles.dialogActions}>
              <TouchableOpacity
                onPress={() => setVisible(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

function WheelColumn({ label, count, value, visible, onChange }) {
  const scrollRef = useRef(null);
  const values = Array.from({ length: count }, (_, index) => index);

  useEffect(() => {
    if (!visible) return undefined;
    const frame = requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({
        y: value * ROW_HEIGHT,
        animated: false,
      }),
    );
    return () => cancelAnimationFrame(frame);
  }, [visible]);

  const updateFromScroll = (event) => {
    const offset = event.nativeEvent.contentOffset.y;
    const nextValue = Math.max(0, Math.min(count - 1, Math.round(offset / ROW_HEIGHT)));
    if (nextValue !== value) onChange(nextValue);
  };

  return (
    <View style={styles.wheelColumn}>
      <Text style={styles.wheelLabel}>{label}</Text>
      <ScrollView
        contentContainerStyle={styles.wheelContent}
        decelerationRate="fast"
        onMomentumScrollEnd={updateFromScroll}
        onScrollEndDrag={updateFromScroll}
        ref={scrollRef}
        snapToInterval={ROW_HEIGHT}
        showsVerticalScrollIndicator
        style={styles.wheel}
      >
        {values.map((item) => (
          <TouchableOpacity
            accessibilityRole="button"
            key={item}
            onPress={() => {
              onChange(item);
              scrollRef.current?.scrollTo({
                y: item * ROW_HEIGHT,
                animated: true,
              });
            }}
            style={[
              styles.wheelItem,
              item === value && styles.wheelItemSelected,
            ]}
          >
            <Text
              style={[
                styles.wheelItemText,
                item === value && styles.wheelItemTextSelected,
              ]}
            >
              {pad(item)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

export function TimeWheelPicker({
  label,
  value,
  onChange,
  defaultValue = "09:00",
}) {
  const [visible, setVisible] = useState(false);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  const openPicker = () => {
    const current = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value || defaultValue);
    setHour(current ? Number(current[1]) : 9);
    setMinute(current ? Number(current[2]) : 0);
    setVisible(true);
  };

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>{label}</Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={openPicker}
          style={styles.fieldButton}
        >
          <Icon name="clock-time-four-outline" size={20} color="#4f8f80" />
          <Text style={[styles.fieldValue, !value && styles.placeholder]}>
            {value || "Select time (24-hour)"}
          </Text>
          <Icon name="chevron-down" size={20} color="#6b756f" />
        </TouchableOpacity>
      </View>
      <Modal
        animationType="fade"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>{label} · 24-hour time</Text>
            <View style={styles.wheels}>
              <WheelColumn
                count={24}
                label="Hour"
                onChange={setHour}
                value={hour}
                visible={visible}
              />
              <Text style={styles.timeSeparator}>:</Text>
              <WheelColumn
                count={60}
                label="Minute"
                onChange={setMinute}
                value={minute}
                visible={visible}
              />
            </View>
            <View style={styles.dialogActions}>
              <TouchableOpacity
                onPress={() => setVisible(false)}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  onChange(`${pad(hour)}:${pad(minute)}`);
                  setVisible(false);
                }}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Select time</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: 12,
    minWidth: 0,
  },
  label: {
    color: "#2f3a33",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  fieldButton: {
    alignItems: "center",
    backgroundColor: "#fafcf9",
    borderColor: "#dbe3db",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  fieldValue: {
    color: "#2f3a33",
    flex: 1,
    fontSize: 14,
  },
  placeholder: {
    color: "#89938d",
  },
  backdrop: {
    alignItems: "center",
    backgroundColor: "rgba(25, 35, 29, 0.48)",
    flex: 1,
    justifyContent: "center",
    padding: 16,
  },
  dialog: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    maxWidth: 420,
    padding: 18,
    width: "100%",
  },
  dialogTitle: {
    color: "#2f3a33",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 14,
  },
  monthHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  monthButton: {
    alignItems: "center",
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  monthLabel: {
    color: "#2f3a33",
    fontSize: 16,
    fontWeight: "600",
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  calendarCell: {
    alignItems: "center",
    justifyContent: "center",
    width: "14.2857%",
    height: 42,
  },
  weekdayLabel: {
    color: "#6b756f",
    fontSize: 12,
    fontWeight: "600",
  },
  dayButton: {
    borderRadius: 21,
  },
  selectedDay: {
    backgroundColor: "#4f8f80",
  },
  dayText: {
    color: "#2f3a33",
    fontSize: 14,
  },
  selectedDayText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  wheels: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "center",
  },
  wheelColumn: {
    alignItems: "center",
    flex: 1,
  },
  wheelLabel: {
    color: "#6b756f",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 6,
  },
  wheel: {
    height: ROW_HEIGHT * 5,
    maxWidth: 120,
    width: "100%",
  },
  wheelContent: {
    paddingVertical: ROW_HEIGHT * 2,
  },
  wheelItem: {
    alignItems: "center",
    height: ROW_HEIGHT,
    justifyContent: "center",
  },
  wheelItemSelected: {
    backgroundColor: "#e7f2ed",
    borderRadius: 8,
  },
  wheelItemText: {
    color: "#6b756f",
    fontSize: 18,
  },
  wheelItemTextSelected: {
    color: "#2f3a33",
    fontSize: 22,
    fontWeight: "700",
  },
  timeSeparator: {
    color: "#2f3a33",
    fontSize: 24,
    fontWeight: "700",
    marginHorizontal: 8,
    marginTop: 16,
  },
  dialogActions: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
    marginTop: 16,
  },
  secondaryButton: {
    alignItems: "center",
    borderColor: "#dbe3db",
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secondaryButtonText: {
    color: "#4f5b52",
    fontSize: 14,
    fontWeight: "600",
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: "#4f8f80",
    borderRadius: 8,
    minHeight: 42,
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "600",
  },
});
