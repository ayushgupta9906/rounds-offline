import React, { useEffect, useState, useRef } from "react";
import {
  AppState,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  StatusBar,
  BackHandler,
} from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import NetInfo from "@react-native-community/netinfo";
import { registerRootComponent } from "expo";
import { openDatabaseSync } from "expo-sqlite";
import { randomUUID } from "expo-crypto";
import { openLog } from "./store";

const log = openLog(openDatabaseSync("rounds.db"));
const ink = "#123c36",
  green = "#006950",
  muted = "#536b65";
const heading = {
  fontSize: 34,
  fontWeight: "800",
  color: ink,
  letterSpacing: -1,
};
const label = { fontWeight: "700", color: ink, fontSize: 16 };
const field = {
  backgroundColor: "white",
  padding: 16,
  borderWidth: 1,
  borderColor: "#ccd9d3",
  borderRadius: 14,
  fontSize: 17,
  color: ink,
};

function Button({ children, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: green,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
        padding: 18,
        borderRadius: 16,
      })}
    >
      <Text style={{ ...label, color: "white", textAlign: "center" }}>
        {children}
      </Text>
    </Pressable>
  );
}

function Form({ close, save }) {
  const [shop, setShop] = useState("");
  const [note, setNote] = useState("");
  const [outcome, choose] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, []);
  function submit() {
    if (lock.current) return;
    lock.current = true;
    try {
      log.add({
        id: randomUUID(),
        shop: shop.trim(),
        outcome,
        note: note.trim(),
        created: Date.now(),
      });
    } catch {
      lock.current = false;
      Alert.alert("Could not save", "Check device storage and try again.");
      return;
    }
    save();
  }
  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ gap: 14, paddingVertical: 20 }}
    >
      <Text onPress={close} style={label}>
        ‹ Cancel
      </Text>
      <Text style={heading}>Log a visit</Text>
      <Text style={label}>Shop name</Text>
      <TextInput
        accessibilityLabel="Shop name"
        style={field}
        value={shop}
        onChangeText={setShop}
        placeholder="Enter shop name"
        placeholderTextColor={muted}
      />
      <Text style={label}>Outcome</Text>
      {["Order placed", "Follow up", "No order", "Shop closed"].map((o) => (
        <Pressable
          key={o}
          accessibilityRole="radio"
          accessibilityState={{ checked: o === outcome }}
          onPress={() => choose(o)}
          style={{
            ...field,
            backgroundColor: o === outcome ? "#d6f4df" : "white",
          }}
        >
          <Text style={label}>
            {o === outcome ? "●   " : "○   "}
            {o}
          </Text>
        </Pressable>
      ))}
      <Text style={label}>Note (optional)</Text>
      <TextInput
        accessibilityLabel="Note"
        multiline
        style={{ ...field, minHeight: 92, textAlignVertical: "top" }}
        value={note}
        onChangeText={setNote}
        placeholder="What happened?"
        placeholderTextColor={muted}
      />
      <Button disabled={!shop.trim() || !outcome} onPress={submit}>
        Save visit
      </Button>
      <Text style={{ textAlign: "center", color: muted }}>
        Saves on this phone, even offline.
      </Text>
    </ScrollView>
  );
}

function Card({ item: v }) {
  return (
    <View
      style={{
        backgroundColor: "white",
        borderRadius: 18,
        padding: 18,
        gap: 8,
        marginBottom: 12,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text style={{ color: muted }}>
          {new Date(v.created).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
        <Text
          style={{
            color: v.synced ? green : "#854800",
            backgroundColor: v.synced ? "#ddf6e7" : "#fff0ce",
            padding: 7,
            borderRadius: 10,
            fontWeight: "600",
          }}
        >
          {v.synced ? "✓  Synced" : v.attempts ? "Retry pending" : "Pending"}
        </Text>
      </View>
      <Text style={{ ...label, fontSize: 21 }}>{v.shop}</Text>
      <Text style={{ color: green, fontWeight: "600" }}>{v.outcome}</Text>
      {!!v.note && (
        <Text style={{ color: muted, lineHeight: 21 }}>{v.note}</Text>
      )}
    </View>
  );
}

function App() {
  const [editing, edit] = useState(false);
  const [rows, setRows] = useState(() => log.today());
  const [online, setOnline] = useState(null);
  const [error, setError] = useState(false);
  const connected = useRef(false);
  async function refresh(force = false) {
    try {
      if (connected.current)
        await log.sync((v) => {
          if (!connected.current) throw Error("offline");
          log.accept(v);
        }, force);
      setRows(log.today());
      setError(false);
    } catch {
      setError(true);
    }
  }
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      connected.current =
        state.isConnected === true && state.isInternetReachable !== false;
      setOnline(connected.current);
      refresh(true);
    });
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") NetInfo.refresh().catch(() => refresh());
    });
    const timer = setInterval(() => refresh(), 5000);
    return () => {
      unsubscribe();
      sub.remove();
      clearInterval(timer);
    };
  }, []);
  return (
    <SafeAreaProvider>
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: "#f1f5ef",
          paddingHorizontal: 20,
          paddingBottom: 12,
        }}
      >
        <StatusBar barStyle="dark-content" />
        {editing ? (
          <Form
            close={() => edit(false)}
            save={() => {
              edit(false);
              refresh();
            }}
          />
        ) : (
          <>
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                marginVertical: 22,
              }}
            >
              <Text style={{ ...label, letterSpacing: 3 }}>ROUNDS</Text>
              <Text style={{ color: online ? green : muted }}>
                {online === null
                  ? "Checking…"
                  : online
                    ? "●  Online"
                    : "○  Offline"}
              </Text>
            </View>
            <Text style={heading}>Today’s visits</Text>
            <Text style={{ color: muted, marginVertical: 12 }}>
              {new Date().toLocaleDateString(undefined, {
                weekday: "long",
                month: "short",
                day: "numeric",
              })}{" "}
              · {rows.length} logged
            </Text>
            {!online && (
              <Text style={{ color: muted, marginBottom: 12 }}>
                Saved locally. Sync resumes when connected.
              </Text>
            )}
            {(error || (online && rows.some((v) => !v.synced))) && (
              <Text
                style={{ ...label, paddingVertical: 12 }}
                onPress={() => refresh(true)}
              >
                {error ? "Storage error. Tap to retry" : "Retry sync ↻"}
              </Text>
            )}
            <FlatList
              data={rows}
              keyExtractor={(v) => v.id}
              renderItem={Card}
              ListEmptyComponent={
                <View
                  style={{ paddingVertical: 48, gap: 10, alignItems: "center" }}
                >
                  <Text style={{ ...label, fontSize: 20 }}>No visits yet</Text>
                  <Text style={{ color: muted }}>
                    Log your first shop stop below.
                  </Text>
                </View>
              }
            />
            <Button onPress={() => edit(true)}>＋ Log a visit</Button>
          </>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
registerRootComponent(App);
