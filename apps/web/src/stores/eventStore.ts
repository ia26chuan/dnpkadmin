import { create } from 'zustand';

interface SelectedEvent {
  id: string;
  name: string;
  date: string;
  venue: string;
  startTime: string;
  endTime: string;
}

interface EventState {
  selectedEvent: SelectedEvent | null;
  setEvent: (event: SelectedEvent | null) => void;
  clearEvent: () => void;
}

const savedEvent = (() => {
  try {
    const raw = localStorage.getItem('cubo_selected_event');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
})();

export const useEventStore = create<EventState>((set) => ({
  selectedEvent: savedEvent,

  setEvent: (event) => {
    if (event) {
      localStorage.setItem('cubo_selected_event', JSON.stringify(event));
    } else {
      localStorage.removeItem('cubo_selected_event');
    }
    set({ selectedEvent: event });
  },

  clearEvent: () => {
    localStorage.removeItem('cubo_selected_event');
    set({ selectedEvent: null });
  },
}));
