import { useState, useMemo } from "react";

export default function App() {
  const [reservations, setReservations] = useState([]);
  const [newReservation, setNewReservation] = useState({
    guestName: "",
    guests: "",
    startTime: "",
  });

  const DURATION = 90;

  function timeToMinutes(t) {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  }

  function minutesToTime(m) {
    return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(
      m % 60
    ).padStart(2, "0")}`;
  }

  // 🪑 TABLE CONFIG
  const seatingOptions = useMemo(() => {
    return [
      { id: "T8", name: "T8", min: 6, max: 6, locks: ["T8"] },
      { id: "T9", name: "T9", min: 2, max: 2, locks: ["T9"] },

      { id: "T10", name: "T10", min: 4, max: 4, locks: ["T10"] },

      { id: "T8+T9", name: "T8 + T9", min: 7, max: 9, locks: ["T8", "T9"] },

      {
        id: "T10_HALF",
        name: "T10 Half",
        min: 2,
        max: 2,
        locks: ["T10_HALF_A"],
      },

      {
        id: "T8+T9+T10_SPLIT",
        name: "T8 + T9 + T10 (split)",
        min: 10,
        max: 10,
        locks: ["T8", "T9", "T10_HALF_A"],
      },

      {
        id: "FULL_MEGA",
        name: "T8 + T9 + T10 FULL",
        min: 11,
        max: 12,
        locks: ["T8", "T9", "T10"],
      },

      { id: "T11", name: "T11", min: 2, max: 2, locks: ["T11"] },
      { id: "T12", name: "T12", min: 2, max: 3, locks: ["T12"] },
      { id: "T15", name: "T15", min: 6, max: 7, locks: ["T15"] },
      { id: "T16", name: "T16", min: 6, max: 7, locks: ["T16"] },
      { id: "T17", name: "T17", min: 4, max: 4, locks: ["T17"] },
      { id: "T18", name: "T18", min: 2, max: 3, locks: ["T18"] },
      { id: "T20", name: "T20", min: 2, max: 2, locks: ["T20"] },
      { id: "T30", name: "T30", min: 2, max: 2, locks: ["T30"] },
    ];
  }, []);

  function addReservation() {
    if (
      !newReservation.guestName ||
      !newReservation.guests ||
      !newReservation.startTime
    )
      return;

    setReservations([
      ...reservations,
      {
        id: Date.now(),
        guestName: newReservation.guestName,
        guests: Number(newReservation.guests),
        startTime: newReservation.startTime,
      },
    ]);

    setNewReservation({ guestName: "", guests: "", startTime: "" });
  }

  function deleteReservation(id) {
    setReservations(reservations.filter((r) => r.id !== id));
  }

  // 🧠 SAFE INITIALIZATION (FIXES YOUR CRASH)
  const results = useMemo(() => {
    const sorted = [...reservations].sort(
      (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
    );

    const schedule = {
      T8: [],
      T9: [],
      T10: [],
      T10_HALF_A: [],
      T11: [],
      T12: [],
      T15: [],
      T16: [],
      T17: [],
      T18: [],
      T20: [],
      T30: [],
    };

    const output = [];

    for (const r of sorted) {
      const start = timeToMinutes(r.startTime);
      const end = start + DURATION;

      let assigned = null;

      const possible = seatingOptions
        .filter((t) => r.guests >= t.min && r.guests <= t.max)
        .sort((a, b) => a.max - b.max);

      // STEP 1: normal allocation
      for (const table of possible) {
        const blocked = table.locks.some((id) =>
          schedule[id].some((b) => start < b.end && end > b.start)
        );

        if (!blocked) {
          assigned = table;

          table.locks.forEach((id) => {
            schedule[id].push({ start, end });
          });

          break;
        }
      }

      // STEP 2: 10-person split logic
      if (!assigned && r.guests === 10) {
        const ok =
          schedule["T8"].every((b) => end <= b.start || start >= b.end) &&
          schedule["T9"].every((b) => end <= b.start || start >= b.end) &&
          schedule["T10_HALF_A"].every((b) => end <= b.start || start >= b.end);

        if (ok) {
          assigned = { id: "SPLIT", name: "T8 + T9 + T10 (split)" };

          schedule["T8"].push({ start, end });
          schedule["T9"].push({ start, end });
          schedule["T10_HALF_A"].push({ start, end });
        }
      }

      // STEP 3: mega merge
      if (!assigned && r.guests > 10) {
        const ok =
          schedule["T8"].every((b) => end <= b.start || start >= b.end) &&
          schedule["T9"].every((b) => end <= b.start || start >= b.end) &&
          schedule["T10"].every((b) => end <= b.start || start >= b.end);

        if (ok) {
          assigned = { id: "MEGA", name: "FULL MERGE" };

          schedule["T8"].push({ start, end });
          schedule["T9"].push({ start, end });
          schedule["T10"].push({ start, end });
        }
      }

      output.push({
        ...r,
        endTime: minutesToTime(end),
        assignedTable: assigned,
      });
    }

    return output;
  }, [reservations, seatingOptions]);

  return (
    <div style={{ padding: 20, fontFamily: "Arial" }}>
      <h1>Restaurant Allocator (Stable Version)</h1>

      <h2>Add Reservation</h2>

      <input
        placeholder="Name"
        value={newReservation.guestName}
        onChange={(e) =>
          setNewReservation({ ...newReservation, guestName: e.target.value })
        }
      />

      <input
        placeholder="Guests"
        type="number"
        value={newReservation.guests}
        onChange={(e) =>
          setNewReservation({ ...newReservation, guests: e.target.value })
        }
      />

      <input
        type="time"
        value={newReservation.startTime}
        onChange={(e) =>
          setNewReservation({ ...newReservation, startTime: e.target.value })
        }
      />

      <button onClick={addReservation}>Add</button>

      <h2>Reservations</h2>

      <ul>
        {results.map((r) => (
          <li key={r.id}>
            <b>{r.guestName}</b> ({r.guests}) — {r.startTime} → {r.endTime}
            <div>
              {r.assignedTable ? (
                <b>{r.assignedTable.name}</b>
              ) : (
                <span style={{ color: "red" }}>No table available</span>
              )}
            </div>
            <button onClick={() => deleteReservation(r.id)}>Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}