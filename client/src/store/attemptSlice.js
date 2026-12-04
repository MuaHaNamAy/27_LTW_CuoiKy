import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { apiRequest } from '../api/api';

const getDraftKey = (attemptId) => `exam_draft_${attemptId}`;

const getAuthToken = () => {
  try {
    const directToken =
      localStorage.getItem('token') || localStorage.getItem('accessToken');
    if (directToken) {
      return directToken.replace(/^"|"$/g, '');
    }

    for (const key of ['auth', 'user', 'authState']) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.token) return parsed.token;
        if (parsed?.accessToken) return parsed.accessToken;
      }
    }
  } catch {
    // Ignore
  }
  return null;
};

const loadDraftFromStorage = (attemptId) => {
  try {
    const raw = localStorage.getItem(getDraftKey(attemptId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const saveDraftToStorage = (attemptId, draftData) => {
  try {
    localStorage.setItem(getDraftKey(attemptId), JSON.stringify(draftData));
  } catch {
    // Ignore
  }
};

export const clearDraftFromStorage = (attemptId) => {
  try {
    localStorage.removeItem(getDraftKey(attemptId));
  } catch {
    // Ignore
  }
};

export const startAttempt = createAsyncThunk(
  'attempt/startAttempt',
  async (payload, { rejectWithValue }) => {
    try {
      const { token: passedToken, ...body } = payload || {};
      const token = passedToken || getAuthToken();

      const res = await apiRequest('/api/attempts', {
        method: 'POST',
        body,
        token,
      });
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(err.message || 'Không thể bắt đầu bài thi');
    }
  }
);

export const fetchAttemptById = createAsyncThunk(
  'attempt/fetchAttemptById',
  async (arg, { rejectWithValue }) => {
    try {
      const attemptId = typeof arg === 'string' ? arg : arg.attemptId;
      const token = (typeof arg === 'object' && arg?.token) || getAuthToken();

      const res = await apiRequest(`/api/attempts/${attemptId}`, {
        method: 'GET',
        token,
      });
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(err.message || 'Không thể tải dữ liệu bài thi');
    }
  }
);

export const submitAttempt = createAsyncThunk(
  'attempt/submitAttempt',
  async (
    { attemptId, autoSubmitted = false, token: passedToken },
    { getState, rejectWithValue }
  ) => {
    try {
      const { answers, tabSwitchCount } = getState().attempt;
      const formattedAnswers = Object.entries(answers).map(
        ([questionId, selectedOptionIds]) => ({
          questionId,
          selectedOptionIds: Array.isArray(selectedOptionIds)
            ? selectedOptionIds
            : [],
        })
      );

      const token = passedToken || getAuthToken();
      const res = await apiRequest(`/api/attempts/${attemptId}/submit`, {
        method: 'POST',
        body: {
          answers: formattedAnswers,
          tabSwitchCount,
          autoSubmitted,
        },
        token,
      });

      clearDraftFromStorage(attemptId);
      return res?.data || res;
    } catch (err) {
      return rejectWithValue(err.message || 'Nộp bài thất bại, vui lòng thử lại');
    }
  }
);

const initialState = {
  currentAttempt: null,
  currentIndex: 0,
  answers: {}, // { [questionId]: string[] }
  flagged: {}, // { [questionId]: true }
  tabSwitchCount: 0,
  loading: false,
  submitting: false,
  error: null,
};

const attemptSlice = createSlice({
  name: 'attempt',
  initialState,
  reducers: {
    setCurrentIndex(state, action) {
      state.currentIndex = action.payload;
    },
    selectOption(state, action) {
      const { questionId, optionId, questionType = 'single' } = action.payload;
      const currentSelected = Array.isArray(state.answers[questionId])
        ? state.answers[questionId]
        : [];

      if (questionType === 'multiple') {
        state.answers[questionId] = currentSelected.includes(optionId)
          ? currentSelected.filter((id) => id !== optionId)
          : [...currentSelected, optionId];
      } else {
        state.answers[questionId] = [optionId];
      }

      if (state.currentAttempt?._id) {
        saveDraftToStorage(state.currentAttempt._id, {
          answers: state.answers,
          flagged: state.flagged,
          tabSwitchCount: state.tabSwitchCount,
        });
      }
    },
    toggleFlagQuestion(state, action) {
      const questionId = action.payload;
      state.flagged[questionId] = !state.flagged[questionId];
      if (state.currentAttempt?._id) {
        saveDraftToStorage(state.currentAttempt._id, {
          answers: state.answers,
          flagged: state.flagged,
          tabSwitchCount: state.tabSwitchCount,
        });
      }
    },
    incrementTabSwitch(state) {
      state.tabSwitchCount += 1;
      if (state.currentAttempt?._id) {
        saveDraftToStorage(state.currentAttempt._id, {
          answers: state.answers,
          flagged: state.flagged,
          tabSwitchCount: state.tabSwitchCount,
        });
      }
    },
    resetAttemptState() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    const hydrateAttempt = (state, attemptData) => {
      state.currentAttempt = attemptData;
      state.currentIndex = 0;

      const serverAnswers = {};
      (attemptData.questions || []).forEach((q) => {
        if (Array.isArray(q.selectedOptionIds) && q.selectedOptionIds.length > 0) {
          serverAnswers[q.questionId] = q.selectedOptionIds;
        }
      });

      if (attemptData.status === 'in_progress') {
        const draft = loadDraftFromStorage(attemptData._id);
        state.answers = { ...serverAnswers, ...(draft?.answers || {}) };
        state.flagged = draft?.flagged || {};
        state.tabSwitchCount = Math.max(
          attemptData.tabSwitchCount || 0,
          draft?.tabSwitchCount || 0
        );
      } else {
        state.answers = serverAnswers;
        state.flagged = {};
        state.tabSwitchCount = attemptData.tabSwitchCount || 0;
        clearDraftFromStorage(attemptData._id);
      }
    };

    builder
      .addCase(startAttempt.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(startAttempt.fulfilled, (state, action) => {
        state.loading = false;
        hydrateAttempt(state, action.payload);
      })
      .addCase(startAttempt.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchAttemptById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttemptById.fulfilled, (state, action) => {
        state.loading = false;
        hydrateAttempt(state, action.payload);
      })
      .addCase(fetchAttemptById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(submitAttempt.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(submitAttempt.fulfilled, (state, action) => {
        state.submitting = false;
        hydrateAttempt(state, action.payload);
      })
      .addCase(submitAttempt.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload;
      });
  },
});

export const {
  setCurrentIndex,
  selectOption,
  toggleFlagQuestion,
  incrementTabSwitch,
  resetAttemptState,
} = attemptSlice.actions;

export default attemptSlice.reducer;